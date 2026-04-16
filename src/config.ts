import { readFileSync, existsSync } from 'fs';
import { resolve } from 'path';
import type { LlmConfig, ModelConfig } from './types.js';

let cached: LlmConfig | null = null;

export function loadConfig(configPath?: string): LlmConfig {
  if (cached) return cached;

  // Priority: explicit path > LLM_CONFIG env (inline JSON) > LLM_CONFIG_PATH env > cwd
  if (configPath) {
    const raw = readFileSync(configPath, 'utf-8');
    cached = JSON.parse(raw) as LlmConfig;
    return cached;
  }

  const envConfig = process.env.LLM_CONFIG;
  if (envConfig) {
    cached = JSON.parse(envConfig) as LlmConfig;
    return cached;
  }

  const envPath = process.env.LLM_CONFIG_PATH;
  const searchPaths = [
    envPath,
    resolve(process.cwd(), 'llm.config.json'),
    resolve(process.cwd(), '..', 'llm.config.json'),
  ].filter(Boolean) as string[];

  for (const p of searchPaths) {
    if (existsSync(p)) {
      const raw = readFileSync(p, 'utf-8');
      cached = JSON.parse(raw) as LlmConfig;
      return cached;
    }
  }

  throw new Error(`llm.config.json not found. Searched: ${searchPaths.join(', ')}. Set LLM_CONFIG env var with inline JSON as an alternative.`);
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
