import type { ModelConfig, CompleteOptions, CompletionResult, StreamChunk } from '../types.js';
export declare function callOpenAICompatible(config: ModelConfig, options: CompleteOptions): Promise<CompletionResult>;
export declare function streamOpenAICompatible(config: ModelConfig, options: CompleteOptions): AsyncGenerator<StreamChunk>;
