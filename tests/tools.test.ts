import { describe, it, expect } from 'vitest';
import {
  toAnthropicTools,
  toOpenAITools,
  extractAnthropicToolCalls,
  extractOpenAIToolCalls,
} from '../src/tools.js';
import type { Tool } from '../src/types.js';

const sampleTools: Tool[] = [
  {
    name: 'update_status',
    description: 'Update pipeline status.',
    parameters: {
      type: 'object',
      properties: {
        entity_name: { type: 'string' },
        new_status: { type: 'string' },
      },
      required: ['entity_name', 'new_status'],
    },
  },
];

describe('toAnthropicTools', () => {
  it('maps parameters to input_schema', () => {
    const result = toAnthropicTools(sampleTools);
    expect(result[0]).toEqual({
      name: 'update_status',
      description: 'Update pipeline status.',
      input_schema: sampleTools[0].parameters,
    });
  });
});

describe('toOpenAITools', () => {
  it('wraps in function format', () => {
    const result = toOpenAITools(sampleTools);
    expect(result[0]).toEqual({
      type: 'function',
      function: {
        name: 'update_status',
        description: 'Update pipeline status.',
        parameters: sampleTools[0].parameters,
      },
    });
  });
});

describe('extractAnthropicToolCalls', () => {
  it('extracts tool_use blocks from content', () => {
    const content = [
      { type: 'text', text: 'I will update the status.' },
      { type: 'tool_use', id: 'call_1', name: 'update_status', input: { entity_name: 'Circuit', new_status: 'engaged' } },
    ];
    const result = extractAnthropicToolCalls(content);
    expect(result).toEqual([
      { id: 'call_1', name: 'update_status', input: { entity_name: 'Circuit', new_status: 'engaged' } },
    ]);
  });

  it('returns empty array when no tool calls', () => {
    const content = [{ type: 'text', text: 'No tools needed.' }];
    expect(extractAnthropicToolCalls(content)).toEqual([]);
  });
});

describe('extractOpenAIToolCalls', () => {
  it('extracts and parses tool calls', () => {
    const toolCalls = [
      { id: 'call_1', function: { name: 'update_status', arguments: '{"entity_name":"Circuit","new_status":"engaged"}' } },
    ];
    const result = extractOpenAIToolCalls(toolCalls);
    expect(result).toEqual([
      { id: 'call_1', name: 'update_status', input: { entity_name: 'Circuit', new_status: 'engaged' } },
    ]);
  });

  it('handles null input', () => {
    expect(extractOpenAIToolCalls(null as any)).toEqual([]);
  });
});
