import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { writeFileSync, unlinkSync } from 'fs';
import { join } from 'path';
import { loadConfig, resolveAlias, resetConfigCache } from '../src/config.js';

const tmpConfig = join(process.cwd(), 'llm.config.test.json');

const testConfig = {
  aliases: {
    'fast-cheap': { provider: 'anthropic', model: 'claude-haiku-4-5-20251001' },
    'reasoning-heavy': { provider: 'anthropic', model: 'claude-sonnet-4-6' },
    'local': { provider: 'openai-compatible', model: 'llama3.1:8b', base_url: 'http://localhost:11434/v1' },
  },
  defaults: { max_tokens: 4096, temperature: 0 },
  cost: { backend: 'jsonl', jsonl_path: './test-costs.jsonl' },
  feature_tag: 'test',
};

beforeEach(() => {
  resetConfigCache();
  writeFileSync(tmpConfig, JSON.stringify(testConfig));
});

describe('loadConfig', () => {
  it('loads config from file', () => {
    const config = loadConfig(tmpConfig);
    expect(config.feature_tag).toBe('test');
    expect(Object.keys(config.aliases)).toHaveLength(3);
  });

  it('throws on missing file', () => {
    // Clear any env vars that could bypass file lookup
    delete process.env.LLM_CONFIG;
    delete process.env.LLM_CONFIG_PATH;
    expect(() => loadConfig('/nonexistent/path.json')).toThrow();
  });
});

describe('resolveAlias', () => {
  it('resolves known alias', () => {
    const config = loadConfig(tmpConfig);
    const resolved = resolveAlias(config, 'fast-cheap');
    expect(resolved.provider).toBe('anthropic');
    expect(resolved.model).toBe('claude-haiku-4-5-20251001');
  });

  it('throws on unknown alias', () => {
    const config = loadConfig(tmpConfig);
    expect(() => resolveAlias(config, 'nonexistent')).toThrow('Unknown model alias');
  });

  it('resolves openai-compatible with base_url', () => {
    const config = loadConfig(tmpConfig);
    const resolved = resolveAlias(config, 'local');
    expect(resolved.provider).toBe('openai-compatible');
    expect(resolved.base_url).toBe('http://localhost:11434/v1');
  });
});

// Cleanup
afterAll(() => {
  try { unlinkSync(tmpConfig); } catch {}
});
