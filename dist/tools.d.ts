import type { Tool, ToolCall } from './types.js';
/**
 * Convert unified tool definitions to Anthropic format.
 * Anthropic uses `input_schema` where the unified format uses `parameters`.
 */
export declare function toAnthropicTools(tools: Tool[]): {
    name: string;
    description: string;
    input_schema: Record<string, unknown>;
}[];
/**
 * Convert unified tool definitions to OpenAI format.
 * OpenAI wraps each tool in { type: "function", function: { ... } }.
 */
export declare function toOpenAITools(tools: Tool[]): {
    type: "function";
    function: {
        name: string;
        description: string;
        parameters: Record<string, unknown>;
    };
}[];
/**
 * Extract tool calls from Anthropic response content blocks.
 */
export declare function extractAnthropicToolCalls(content: any[]): ToolCall[];
/**
 * Extract tool calls from OpenAI response.
 */
export declare function extractOpenAIToolCalls(toolCalls: any[]): ToolCall[];
