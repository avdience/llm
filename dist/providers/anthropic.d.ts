import type { ModelConfig, CompleteOptions, CompletionResult, StreamChunk } from '../types.js';
export declare function callAnthropic(config: ModelConfig, options: CompleteOptions): Promise<CompletionResult>;
export declare function streamAnthropic(config: ModelConfig, options: CompleteOptions): AsyncGenerator<StreamChunk>;
