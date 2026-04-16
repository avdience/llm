import OpenAI from 'openai';
import { toOpenAITools, extractOpenAIToolCalls } from '../tools.js';
function getClient(config) {
    const apiKeyEnv = config.api_key_env;
    const apiKey = apiKeyEnv ? (process.env[apiKeyEnv] ?? 'no-key') : 'no-key';
    return new OpenAI({
        baseURL: config.base_url,
        apiKey,
    });
}
function buildMessages(options) {
    const msgs = [];
    if (options.system) {
        msgs.push({ role: 'system', content: options.system });
    }
    for (const m of options.messages) {
        msgs.push({ role: m.role, content: m.content });
    }
    return msgs;
}
export async function callOpenAICompatible(config, options) {
    const client = getClient(config);
    const params = {
        model: config.model,
        messages: buildMessages(options),
        max_tokens: options.max_tokens ?? 4096,
    };
    if (options.temperature !== undefined)
        params.temperature = options.temperature;
    if (options.stop_sequences)
        params.stop = options.stop_sequences;
    if (options.tools?.length)
        params.tools = toOpenAITools(options.tools);
    const response = await client.chat.completions.create(params);
    const choice = response.choices[0];
    const text = choice?.message?.content ?? '';
    const rawToolCalls = choice?.message?.tool_calls;
    const stopReason = choice?.finish_reason === 'tool_calls'
        ? 'tool_use'
        : choice?.finish_reason === 'length'
            ? 'max_tokens'
            : 'end';
    return {
        text,
        tool_calls: rawToolCalls ? extractOpenAIToolCalls(rawToolCalls) : [],
        stop_reason: stopReason,
        usage: {
            input_tokens: response.usage?.prompt_tokens ?? 0,
            output_tokens: response.usage?.completion_tokens ?? 0,
        },
        model: response.model,
        provider: 'openai-compatible',
        latency_ms: 0,
    };
}
export async function* streamOpenAICompatible(config, options) {
    const client = getClient(config);
    const params = {
        model: config.model,
        messages: buildMessages(options),
        max_tokens: options.max_tokens ?? 4096,
        stream: true,
    };
    if (options.temperature !== undefined)
        params.temperature = options.temperature;
    if (options.tools?.length)
        params.tools = toOpenAITools(options.tools);
    const stream = await client.chat.completions.create(params);
    for await (const chunk of stream) {
        const delta = chunk.choices?.[0]?.delta;
        if (delta?.content) {
            yield { type: 'text', text: delta.content };
        }
    }
    yield { type: 'done' };
}
