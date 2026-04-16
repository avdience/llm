import { readFileSync, existsSync } from 'fs';
import { resolve } from 'path';
import type { LlmConfig, ModelConfig } from './types.js';

let cached: LlmConfig | null = null;

export function loadConfig(configPath?: string): LlmConfig {
  if (cached) return cached;

  const path = configPath ?? resolve(process.cwd(), 'llm.config.json');

  if (!existsSync(path)) {
    throw new Error(`llm.config.json not found at ${path}`);
  }

  const raw = readFileSync(path, 'utf-8');
  cached = JSON.parse(raw) as LlmConfig;
  return cached;
}

export function resolveAlias(config: LlmConfig, alias: string): ModelConfig {
  const resolved = config.aliases[alias];
  if (!resolved) {
    throw new Error(
      `Unknown model alias "${alias}". Available: ${Object.keys(config.aliases).join(', ')}`,
    );
  }
  return resolved;
}

export function resetConfigCache(): void {
  cached = null;
}
