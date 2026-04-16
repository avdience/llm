/**
 * Convert unified tool definitions to Anthropic format.
 * Anthropic uses `input_schema` where the unified format uses `parameters`.
 */
export function toAnthropicTools(tools) {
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
export function toOpenAITools(tools) {
    return tools.map((t) => ({
        type: 'function',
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
export function extractAnthropicToolCalls(content) {
    return content
        .filter((c) => c.type === 'tool_use')
        .map((c) => ({ id: c.id, name: c.name, input: c.input }));
}
/**
 * Extract tool calls from OpenAI response.
 */
export function extractOpenAIToolCalls(toolCalls) {
    return (toolCalls ?? []).map((tc) => ({
        id: tc.id,
        name: tc.function.name,
        input: JSON.parse(tc.function.arguments),
    }));
}
