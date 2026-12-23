import { describe, it, expect, vi, beforeEach } from 'vitest';

const sent: any[] = [];
let nextResponse: any = null;

vi.mock('@anthropic-ai/sdk', () => ({
  default: class {
    messages = {
      create: async (params: any) => {
        sent.push(params);
        return nextResponse;
      },
      stream: (params: any) => {
        sent.push(params);
        return (async function* () {})();
      },
    };
  },
}));

const { callAnthropic, streamAnthropic } = await import('../src/providers/anthropic.js');

function reply(stop_reason = 'end_turn', text = 'ok') {
  return {
    content: text ? [{ type: 'text', text }] : [],
    stop_reason,
    usage: { input_tokens: 10, output_tokens: 2 },
    model: 'claude-sonnet-5-5',
  };
}

const ask = { alias: 'reasoning-heavy', messages: [{ role: 'user' as const, content: 'hi' }] };

beforeEach(() => {
  sent.length = 0;
  nextResponse = reply();
  process.env.ANTHROPIC_API_KEY = 'test-key-not-real';
});

describe('current Claude models', () => {
  it('drop temperature that the model would reject, even when the caller passes 0', async () => {
    await callAnthropic(
      { provider: 'anthropic', model: 'claude-sonnet-5-5' },
      { ...ask, temperature: 0 },
    );
    expect(sent[0]).not.toHaveProperty('temperature');
  });

  it('still send temperature to older models that accept it', async () => {
    await callAnthropic(
      { provider: 'anthropic', model: 'claude-sonnet-4-6' },
      { ...ask, temperature: 0 },
    );
    expect(sent[0].temperature).toBe(0);
  });

  it('report a refusal instead of passing it off as an empty answer', async () => {
    nextResponse = reply('refusal', '');
    const out = await callAnthropic({ provider: 'anthropic', model: 'claude-sonnet-5-5' }, ask);
    expect(out.stop_reason).toBe('refusal');
  });

  it('pass a configured effort level as output_config.effort', async () => {
    await callAnthropic({ provider: 'anthropic', model: 'claude-haiku-5-5', effort: 'low' }, ask);
    expect(sent[0].output_config).toEqual({ effort: 'low' });
  });

  it('leave effort out when the model setting has none', async () => {
    await callAnthropic({ provider: 'anthropic', model: 'claude-haiku-5-5' }, ask);
    expect(sent[0]).not.toHaveProperty('output_config');
  });

  it('apply the same temperature and effort rules when streaming', async () => {
    const chunks = streamAnthropic(
      { provider: 'anthropic', model: 'claude-sonnet-5-5', effort: 'medium' },
      { ...ask, temperature: 0 },
    );
    for await (const _ of chunks) {
      // drain
    }
    expect(sent[0]).not.toHaveProperty('temperature');
    expect(sent[0].output_config).toEqual({ effort: 'medium' });
  });
});
