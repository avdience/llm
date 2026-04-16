# @avdience/llm

Provider-portable LLM abstraction for the Avdience portfolio. Swap between Anthropic, OpenAI, and local models by changing config, not code.

Published to GitHub Packages under the `avdience` org.

## Install

Add `.npmrc` to your repo:

```
@avdience:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${NPM_TOKEN}
```

Then install:

```bash
npm install @avdience/llm
```

For Vercel deployments, add `NPM_TOKEN` as an environment variable in the project settings.

## Configure

Create `llm.config.json` in your repo root:

```json
{
  "aliases": {
    "fast-cheap": { "provider": "anthropic", "model": "claude-haiku-4-5-20251001" },
    "reasoning-heavy": { "provider": "anthropic", "model": "claude-sonnet-4-6" },
    "fast-cheap-fallback": { "provider": "openai", "model": "gpt-4o-mini" },
    "local": {
      "provider": "openai-compatible",
      "model": "llama3.1:8b",
      "base_url": "http://localhost:11434/v1",
      "api_key_env": "OLLAMA_API_KEY"
    }
  },
  "defaults": {
    "max_tokens": 4096,
    "temperature": 0
  },
  "cost": {
    "backend": "jsonl",
    "jsonl_path": "./costs.jsonl"
  },
  "feature_tag": "my-repo"
}
```

### Providers

| Provider | `api_key_env` default | Notes |
|----------|----------------------|-------|
| `anthropic` | `ANTHROPIC_API_KEY` | Claude models |
| `openai` | `OPENAI_API_KEY` | GPT models |
| `openai-compatible` | none (set `api_key_env`) | Ollama, LM Studio, vLLM, OpenRouter, Gemini via OpenAI-compat endpoint |

### Failover

Name an alias with the `-fallback` suffix. If `"fast-cheap"` fails after retries, `"fast-cheap-fallback"` is called automatically.

### Cost backends

| Backend | Config | When to use |
|---------|--------|-------------|
| `jsonl` | `"jsonl_path": "./costs.jsonl"` | Local dev |
| `postgres` | `"backend": "postgres"` | Production (needs `POSTGRES_URL` env var) |
| `axiom` | `"backend": "axiom"` | Cross-repo observability (needs `AXIOM_TOKEN`, `AXIOM_ORG_ID`) |

## API

### `complete(options): Promise<CompletionResult>`

Single completion. Retries on 429/5xx with exponential backoff. Falls over to the `-fallback` alias if configured.

```javascript
import { complete } from '@avdience/llm';

const result = await complete({
  alias: 'fast-cheap',
  system: 'You are a helpful assistant.',
  messages: [{ role: 'user', content: 'What is 2+2?' }],
  max_tokens: 100,
  temperature: 0,
  feature: 'math-check',
});

console.log(result.text);       // "4"
console.log(result.usage);      // { input_tokens: 25, output_tokens: 3 }
console.log(result.latency_ms); // 180
```

### `completeTool(options, executor, maxIterations?): Promise<CompletionResult>`

Tool-use loop. Calls `complete()`, executes tools via `executor`, feeds results back until the model stops calling tools or `maxIterations` is reached.

```javascript
import { completeTool } from '@avdience/llm';

const tools = [
  {
    name: 'get_weather',
    description: 'Get current weather for a city.',
    parameters: {
      type: 'object',
      properties: { city: { type: 'string' } },
      required: ['city'],
    },
  },
];

async function executor(name, input) {
  if (name === 'get_weather') return `${input.city}: 18C, sunny`;
  return 'Unknown tool';
}

const result = await completeTool(
  {
    alias: 'reasoning-heavy',
    messages: [{ role: 'user', content: 'Weather in London?' }],
    tools,
    feature: 'weather-chat',
  },
  executor,
  5,
);

console.log(result.text); // "It's 18C and sunny in London."
```

### `stream(options): AsyncGenerator<StreamChunk>`

Streaming completion. Returns an async iterable. No retry or failover (streaming calls are long-lived).

```javascript
import { stream } from '@avdience/llm';

for await (const chunk of stream({
  alias: 'reasoning-heavy',
  messages: [{ role: 'user', content: 'Write a haiku.' }],
})) {
  if (chunk.type === 'text') process.stdout.write(chunk.text);
}
```

### `loadPrompt(id, vars?, promptsDir?): string`

Load a prompt from the `prompts/` directory by ID. Strips YAML frontmatter and substitutes `{variable}` placeholders.

```javascript
import { loadPrompt } from '@avdience/llm';

const prompt = loadPrompt('circuit.intent-detection', { question: 'How many guests?' });
```

Prompt file (`prompts/circuit/intent-detection.md`):

```markdown
---
id: circuit.intent-detection
version: 1
---

Classify this question: {question}
Respond with one word: DATA, DRAFT, RECOMMENDATION, SENTIMENT, or ACTION.
```

## Tool definitions

Tools use OpenAI's `parameters` format (JSON Schema). The package auto-maps to Anthropic's `input_schema` format when calling Claude.

```javascript
// This works with both Anthropic and OpenAI
const tools = [{
  name: 'search',
  description: 'Search the database.',
  parameters: {
    type: 'object',
    properties: { query: { type: 'string' } },
    required: ['query'],
  },
}];
```

## Swapping providers

Change `llm.config.json`. No code changes.

```diff
  "aliases": {
-   "fast-cheap": { "provider": "anthropic", "model": "claude-haiku-4-5-20251001" },
+   "fast-cheap": { "provider": "openai", "model": "gpt-4o-mini" },
  }
```

## Publishing updates

```bash
cd llm/
# Make changes, then:
npm version patch
npm run build
npm publish --registry=https://npm.pkg.github.com
git push && git push --tags
```

Consumers update with:

```bash
npm update @avdience/llm
```

## Currently consuming

| Repo | Aliases used | Status |
|------|-------------|--------|
| circuit | `fast-cheap`, `reasoning-heavy` | Merged |
| lineconic-live | `reasoning-heavy` | Merged |
| avdience | -- | Deferred Q2 2027 |
| avdience-admin | -- | Deferred Q2 2027 |
