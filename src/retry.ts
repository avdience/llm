export interface RetryConfig {
  maxRetries: number;
  baseDelayMs: number;
}

function isRetryable(err: any): boolean {
  const status = err?.status ?? err?.statusCode;
  return status === 429 || (status >= 500 && status < 600);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Retry with exponential backoff, then failover.
 *
 * 1. Call primaryFn up to maxRetries+1 times on retryable errors (429, 5xx).
 * 2. If all attempts fail and failoverFn is provided, call failoverFn once.
 * 3. Non-retryable errors (401, 400, etc.) throw immediately.
 */
export async function withRetry<T>(
  primaryFn: () => Promise<T>,
  failoverFn: (() => Promise<T>) | null,
  config: RetryConfig,
): Promise<T> {
  let lastError: Error | undefined;

  for (let attempt = 0; attempt <= config.maxRetries; attempt++) {
    try {
      return await primaryFn();
    } catch (err: any) {
      if (!isRetryable(err)) throw err;
      lastError = err;
      if (attempt < config.maxRetries) {
        await sleep(config.baseDelayMs * Math.pow(2, attempt));
      }
    }
  }

  if (failoverFn) {
    return await failoverFn();
  }

  throw lastError!;
}
