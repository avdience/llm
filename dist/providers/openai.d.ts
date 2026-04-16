import type { ModelConfig, CompleteOptions, CompletionResult, StreamChunk } from '../types.js';
export declare function callOpenAI(config: ModelConfig, options: CompleteOptions): Promise<CompletionResult>;
export declare function streamOpenAI(config: ModelConfig, options: CompleteOptions): AsyncGenerator<StreamChunk>;
