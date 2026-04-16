import Anthropic from '@anthropic-ai/sdk';
import type {
  ModelConfig,
  CompleteOptions,
  CompletionResult,
  StreamChunk,
  ContentBlock,
} from '../types.js';
import { toAnthropicTools, extractAnthropicToolCalls } from '../tools.js';

let client: Anthropic | null = null;

function getClient(config: ModelConfig): Anthropic {
  const apiKeyEnv = config.api_key_env ?? 'ANTHROPIC_API_KEY';
  const apiKey = process.env[apiKeyEnv];
  if (!apiKey) throw new Error(`Missing env var ${apiKeyEnv}`);

  if (!client) {
    client = new Anthropic({ apiKey });
  }
  return client;
}

export async function callAnthropic(
  config: ModelConfig,
  options: CompleteOptions,
): Promise<CompletionResult> {
  const anthropic = getClient(config);

  const params: any = {
    model: config.model,
    max_tokens: options.max_tokens ?? 4096,
    messages: options.messages.map((m) => ({
      role: m.role,
      content: m.content,
    })),
  };

  if (options.system) params.system = options.system;
  if (options.temperature !== undefined) params.temperature = options.temperature;
  if (options.stop_sequences) params.stop_sequences = options.stop_sequences;
  if (options.tools?.length) params.tools = toAnthropicTools(options.tools);

  const response = await anthropic.messages.create(params);

  const textParts: string[] = [];
  for (const block of response.content) {
    if (block.type === 'text') textParts.push(block.text);
  }

  const stopReason =
    response.stop_reason === 'tool_use'
      ? 'tool_use'
      : response.stop_reason === 'max_tokens'
        ? 'max_tokens'
        : 'end';

  return {
    text: textParts.join(''),
    tool_calls: extractAnthropicToolCalls(response.content as any[]),
    stop_reason: stopReason,
    usage: {
      input_tokens: response.usage.input_tokens,
      output_tokens: response.usage.output_tokens,
    },
    model: response.model,
    provider: 'anthropic',
    latency_ms: 0,
  };
}

export async function* streamAnthropic(
  config: ModelConfig,
  options: CompleteOptions,
): AsyncGenerator<StreamChunk> {
  const anthropic = getClient(config);

  const params: any = {
    model: config.model,
    max_tokens: options.max_tokens ?? 4096,
    messages: options.messages.map((m) => ({
      role: m.role,
      content: m.content,
    })),
  };

  if (options.system) params.system = options.system;
  if (options.temperature !== undefined) params.temperature = options.temperature;
  if (options.tools?.length) params.tools = toAnthropicTools(options.tools);

  const stream = anthropic.messages.stream(params);

  for await (const event of stream) {
    if (event.type === 'content_block_delta') {
      const delta = event.delta as any;
      if (delta.type === 'text_delta') {
        yield { type: 'text', text: delta.text };
      }
    }
  }

  yield { type: 'done' };
}
