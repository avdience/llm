import type { Tool, ToolCall } from './types.js';

/**
 * Convert unified tool definitions to Anthropic format.
 * Anthropic uses `input_schema` where the unified format uses `parameters`.
 */
export function toAnthropicTools(tools: Tool[]) {
  return tools.map((t) => ({
    name: t.name,
    description: t.description,
    input_schema: t.parameters,
  }));
}

/**
 * Convert unified tool definitions to OpenAI format.
 * OpenAI wraps each tool in { type: "function", function: { ... } }.
 */
export function toOpenAITools(tools: Tool[]) {
  return tools.map((t) => ({
    type: 'function' as const,
    function: {
      name: t.name,
      description: t.description,
      parameters: t.parameters,
    },
  }));
}

/**
 * Extract tool calls from Anthropic response content blocks.
 */
export function extractAnthropicToolCalls(content: any[]): ToolCall[] {
  return content
    .filter((c: any) => c.type === 'tool_use')
    .map((c: any) => ({ id: c.id, name: c.name, input: c.input }));
}

/**
 * Extract tool calls from OpenAI response.
 */
export function extractOpenAIToolCalls(toolCalls: any[]): ToolCall[] {
  return (toolCalls ?? []).map((tc: any) => ({
    id: tc.id,
    name: tc.function.name,
    input: JSON.parse(tc.function.arguments),
  }));
}
