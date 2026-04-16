export type {
  ModelConfig,
  LlmConfig,
  CompleteOptions,
  Message,
  ContentBlock,
  Tool,
  CompletionResult,
  ToolCall,
  StreamChunk,
  CostEntry,
} from './types.js';

export { loadConfig, resolveAlias, resetConfigCache } from './config.js';
export { loadPrompt } from './prompts.js';
export { toAnthropicTools, toOpenAITools } from './tools.js';

import { loadConfig, resolveAlias } from './config.js';
import { callAnthropic, streamAnthropic } from './providers/anthropic.js';
import { callOpenAI, streamOpenAI } from './providers/openai.js';
import {
  callOpenAICompatible,
  streamOpenAICompatible,
} from './providers/openai-compatible.js';
import { logCost } from './cost.js';
import { withRetry } from './retry.js';
import type {
  CompleteOptions,
  CompletionResult,
  ContentBlock,
  ModelConfig,
  StreamChunk,
} from './types.js';

function callProvider(resolved: ModelConfig, options: CompleteOptions) {
  switch (resolved.provider) {
    case 'anthropic':
      return callAnthropic(resolved, options);
    case 'openai':
      return callOpenAI(resolved, options);
    case 'openai-compatible':
      return callOpenAICompatible(resolved, options);
    default:
      throw new Error(`Unsupported provider: ${resolved.provider}`);
  }
}

/**
 * Single completion. Returns text + tool calls + usage.
 * Retries on 429/5xx with exponential backoff. Falls over to
 * the "-fallback" alias if all retries fail and one is configured.
 */
export async function complete(options: CompleteOptions): Promise<CompletionResult> {
  const config = loadConfig();
  const primary = resolveAlias(config, options.alias);
  const fallbackAlias = options.alias + '-fallback';
  const fallback = config.aliases[fallbackAlias]
    ? resolveAlias(config, fallbackAlias)
    : null;

  const start = Date.now();

  const result = await withRetry(
    () => callProvider(primary, options),
    fallback ? () => callProvider(fallback, options) : null,
    { maxRetries: 2, baseDelayMs: 1000 },
  );

  result.latency_ms = Date.now() - start;

  logCost(
    {
      timestamp: new Date().toISOString(),
      feature: options.feature ?? 'unknown',
      repo: config.feature_tag,
      model: result.model,
      provider: result.provider,
      input_tokens: result.usage.input_tokens,
      output_tokens: result.usage.output_tokens,
      latency_ms: result.latency_ms,
    },
    config,
  );

  return result;
}

/**
 * Streaming completion. Returns async iterable of chunks.
 * No retry or failover (streaming calls are long-lived).
 */
export async function* stream(
  options: CompleteOptions,
): AsyncGenerator<StreamChunk> {
  const config = loadConfig();
  const resolved = resolveAlias(config, options.alias);

  switch (resolved.provider) {
    case 'anthropic':
      yield* streamAnthropic(resolved, options);
      break;
    case 'openai':
      yield* streamOpenAI(resolved, options);
      break;
    case 'openai-compatible':
      yield* streamOpenAICompatible(resolved, options);
      break;
  }
}

/**
 * Tool-use loop. Calls complete(), executes tools via the provided
 * executor, feeds results back as tool_result messages.
 * Returns the final CompletionResult after all tools resolve or
 * maxIterations is reached.
 */
export async function completeTool(
  options: CompleteOptions,
  executor: (name: string, input: Record<string, unknown>) => Promise<string>,
  maxIterations = 5,
): Promise<CompletionResult> {
  const messages = [...options.messages];
  let result: CompletionResult;
  let iterations = 0;

  do {
    result = await complete({ ...options, messages });

    if (result.stop_reason !== 'tool_use' || iterations >= maxIterations) break;
    iterations++;

    const assistantContent: ContentBlock[] = [];
    if (result.text)
      assistantContent.push({ type: 'text', text: result.text });
    for (const tc of result.tool_calls) {
      assistantContent.push({
        type: 'tool_use',
        id: tc.id,
        name: tc.name,
        input: tc.input,
      });
    }
    messages.push({ role: 'assistant', content: assistantContent });

    const toolResults: ContentBlock[] = [];
    for (const tc of result.tool_calls) {
      const output = await executor(tc.name, tc.input);
      toolResults.push({
        type: 'tool_result',
        tool_use_id: tc.id,
        content: output,
      });
    }
    messages.push({ role: 'user', content: toolResults });
  } while (result.stop_reason === 'tool_use');

  return result;
}
