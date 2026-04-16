import type { LlmConfig, ModelConfig } from './types.js';
export declare function loadConfig(configPath?: string): LlmConfig;
export declare function resolveAlias(config: LlmConfig, alias: string): ModelConfig;
export declare function resetConfigCache(): void;
