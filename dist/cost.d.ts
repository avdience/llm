import type { CostEntry, LlmConfig } from './types.js';
/**
 * Log a cost entry. Backend selected by config.
 * Fire-and-forget: never blocks or throws on the calling path.
 */
export declare function logCost(entry: CostEntry, config: LlmConfig): void;
