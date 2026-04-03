import { jsonrepair } from 'jsonrepair';
import { composePromptBundle } from './prompt-composer.js';
import { normalizeProviderResponse } from './response-normalizer.js';

function buildEndpoint(baseUrl) {
  const trimmed = String(baseUrl || '').trim().replace(/\/+$/, '');

  if (!trimmed) {
    throw new Error('请先填写兼容 OpenAI 的 Base URL');
  }

  return trimmed.endsWith('/chat/completions') ? trimmed : `${trimmed}/chat/completions`;
}

export async function requestOpenAICompatible(settings, question, orchestration) {
  const endpoint = buildEndpoint(settings.baseUrl);
  const apiKey = String(settings.apiKey || '').trim();
  const prompt = composePromptBundle({ question, orchestration });

  if (!apiKey) {
    throw new Error('远程模式需要 API Key');
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: settings.model || 'gpt-4.1-mini',
      temperature: 0.6,
      messages: [
        { role: 'developer', content: prompt.developer },
        { role: 'user', content: prompt.user },
      ],
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`远程请求失败：${response.status} ${errorText.slice(0, 120)}`);
  }

  const payload = await response.json();
  const parsed = parseProviderPayload(payload);
  return normalizeProviderResponse({ question, payload: parsed });
}

export function parseProviderPayload(payload) {
  const message = payload?.choices?.[0]?.message;

  if (!message) {
    throw new Error('远程模型没有返回 message');
  }

  const toolArguments = message.tool_calls?.[0]?.function?.arguments;
  if (typeof toolArguments === 'string' && toolArguments.trim()) {
    return safeParseJson(toolArguments);
  }

  const functionArguments = message.function_call?.arguments;
  if (typeof functionArguments === 'string' && functionArguments.trim()) {
    return safeParseJson(functionArguments);
  }

  const content = extractMessageContent(message.content);
  if (!content) {
    throw new Error('远程模型没有返回可解析的内容');
  }

  return safeParseJson(extractJsonCandidate(content));
}

function extractMessageContent(content) {
  if (typeof content === 'string') {
    return content;
  }

  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === 'string') return part;
        if (part?.type === 'text') return part.text || '';
        return '';
      })
      .join('\n')
      .trim();
  }

  return '';
}

function extractJsonCandidate(content) {
  const trimmed = content.trim();
  if (trimmed.startsWith('{')) return trimmed;

  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]+?)```/i);
  if (fenced) return fenced[1].trim();

  const start = trimmed.indexOf('{');
  const end = trimmed.lastIndexOf('}');
  if (start !== -1 && end !== -1 && end > start) {
    return trimmed.slice(start, end + 1);
  }

  throw new Error('无法从远程模型返回中提取 JSON');
}

function safeParseJson(input) {
  try {
    return JSON.parse(input);
  } catch (error) {
    try {
      return JSON.parse(jsonrepair(input));
    } catch {
      throw error;
    }
  }
}
