export type { ModelConfig, LlmConfig, CompleteOptions, Message, ContentBlock, Tool, CompletionResult, ToolCall, StreamChunk, CostEntry, } from './types.js';
export { loadConfig, resolveAlias, resetConfigCache } from './config.js';
export { loadPrompt } from './prompts.js';
export { toAnthropicTools, toOpenAITools } from './tools.js';
import type { CompleteOptions, CompletionResult, StreamChunk } from './types.js';
/**
 * Single completion. Returns text + tool calls + usage.
 * Retries on 429/5xx with exponential backoff. Falls over to
 * the "-fallback" alias if all retries fail and one is configured.
 */
export declare function complete(options: CompleteOptions): Promise<CompletionResult>;
/**
 * Streaming completion. Returns async iterable of chunks.
 * No retry or failover (streaming calls are long-lived).
 */
export declare function stream(options: CompleteOptions): AsyncGenerator<StreamChunk>;
/**
 * Tool-use loop. Calls complete(), executes tools via the provided
 * executor, feeds results back as tool_result messages.
 * Returns the final CompletionResult after all tools resolve or
 * maxIterations is reached.
 */
export declare function completeTool(options: CompleteOptions, executor: (name: string, input: Record<string, unknown>) => Promise<string>, maxIterations?: number): Promise<CompletionResult>;
