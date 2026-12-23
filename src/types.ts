export interface ModelConfig {
  provider: 'anthropic' | 'openai' | 'openai-compatible';
  model: string;
  base_url?: string;
  api_key_env?: string;
  /** Anthropic only: sent as output_config.effort. Haiku 5.5 and Opus 5.5 default to medium. */
  effort?: 'low' | 'medium' | 'high' | 'xhigh' | 'max';
}

export interface LlmConfig {
  aliases: Record<string, ModelConfig>;
  defaults?: {
    max_tokens?: number;
    temperature?: number;
  };
  cost?: {
    backend: 'jsonl' | 'postgres' | 'axiom';
    jsonl_path?: string;
  };
  feature_tag: string;
}

export interface CompleteOptions {
  alias: string;
  system?: string;
  messages: Message[];
  max_tokens?: number;
  temperature?: number;
  tools?: Tool[];
  stop_sequences?: string[];
  feature?: string;
}

export interface Message {
  role: 'user' | 'assistant';
  content: string | ContentBlock[];
}

export interface ContentBlock {
  type: 'text' | 'tool_use' | 'tool_result';
  text?: string;
  id?: string;
  name?: string;
  input?: Record<string, unknown>;
  tool_use_id?: string;
  content?: string;
  is_error?: boolean;
}

export interface Tool {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

export interface CompletionResult {
  text: string;
  tool_calls: ToolCall[];
  stop_reason: 'end' | 'tool_use' | 'max_tokens' | 'refusal';
  usage: { input_tokens: number; output_tokens: number };
  model: string;
  provider: string;
  latency_ms: number;
}

export interface ToolCall {
  id: string;
  name: string;
  input: Record<string, unknown>;
}

export interface StreamChunk {
  type: 'text' | 'tool_use_start' | 'tool_use_delta' | 'done';
  text?: string;
  tool_call?: ToolCall;
}

export interface CostEntry {
  timestamp: string;
  feature: string;
  repo: string;
  model: string;
  provider: string;
  input_tokens: number;
  output_tokens: number;
  latency_ms: number;
}
