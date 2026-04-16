import { describe, it, expect } from 'vitest';
import { withRetry } from '../src/retry.js';

describe('withRetry', () => {
  it('returns on first success', async () => {
    const result = await withRetry(
      () => Promise.resolve('ok'),
      null,
      { maxRetries: 2, baseDelayMs: 10 },
    );
    expect(result).toBe('ok');
  });

  it('retries on 429 and succeeds', async () => {
    let attempts = 0;
    const result = await withRetry(
      () => {
        attempts++;
        if (attempts < 2) {
          const err: any = new Error('rate limited');
          err.status = 429;
          throw err;
        }
        return Promise.resolve('recovered');
      },
      null,
      { maxRetries: 2, baseDelayMs: 10 },
    );
    expect(result).toBe('recovered');
    expect(attempts).toBe(2);
  });

  it('retries on 500 and succeeds', async () => {
    let attempts = 0;
    const result = await withRetry(
      () => {
        attempts++;
        if (attempts < 2) {
          const err: any = new Error('server error');
          err.status = 500;
          throw err;
        }
        return Promise.resolve('recovered');
      },
      null,
      { maxRetries: 2, baseDelayMs: 10 },
    );
    expect(result).toBe('recovered');
  });

  it('throws immediately on 401', async () => {
    const err: any = new Error('unauthorized');
    err.status = 401;
    await expect(
      withRetry(() => Promise.reject(err), null, { maxRetries: 2, baseDelayMs: 10 }),
    ).rejects.toThrow('unauthorized');
  });

  it('falls over to failover after retries exhausted', async () => {
    const err: any = new Error('server error');
    err.status = 500;
    const result = await withRetry(
      () => Promise.reject(err),
      () => Promise.resolve('failover-result'),
      { maxRetries: 1, baseDelayMs: 10 },
    );
    expect(result).toBe('failover-result');
  });

  it('throws last error when no failover and retries exhausted', async () => {
    const err: any = new Error('server error');
    err.status = 500;
    await expect(
      withRetry(() => Promise.reject(err), null, { maxRetries: 1, baseDelayMs: 10 }),
    ).rejects.toThrow('server error');
  });
});
