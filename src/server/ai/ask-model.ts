export type AiMessage = {
  role: 'system' | 'user';
  content: string;
};

export type AiRequestOptions = {
  maxTokens?: number;
};

export type AiClient = {
  complete(messages: AiMessage[], options?: AiRequestOptions): Promise<string>;
};

export class MockAiClient implements AiClient {
  constructor(private readonly responder?: (messages: AiMessage[]) => string) {}

  async complete(messages: AiMessage[]): Promise<string> {
    if (this.responder) return this.responder(messages);

    const lastUserMessage =
      messages.filter((m) => m.role === 'user').at(-1)?.content.toLowerCase() ?? '';
    const systemMessage =
      messages.find((m) => m.role === 'system')?.content.toLowerCase() ?? '';

    if (systemMessage.includes('kategori') || lastUserMessage.includes('kategori')) {
      return '{"categoryName":"Diğer","confidence":"low"}';
    }

    return 'Mock modunda çalışıyorum. Harcamalarını, bütçeni ve tekrarlayan ödemelerini analiz edebilmem için gerçek bir API anahtarı tanımlayabilirsin.';
  }
}

async function completeWithAnthropic(
  messages: AiMessage[],
  apiKey: string,
  model: string,
  options?: AiRequestOptions,
): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20_000);
  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model,
        max_tokens: options?.maxTokens ?? 600,
        system: messages.find((message) => message.role === 'system')?.content ?? '',
        messages: messages
          .filter((message) => message.role === 'user')
          .map((message) => ({ role: 'user', content: message.content })),
      }),
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`AI sağlayıcısı ${response.status} döndürdü.`);
    const payload = (await response.json()) as {
      content?: Array<{ type?: string; text?: string }>;
    };
    return (
      payload.content
        ?.filter((block) => block.type === 'text')
        .map((block) => block.text ?? '')
        .join('')
        .trim() ?? ''
    );
  } finally {
    clearTimeout(timeout);
  }
}

export function createAiClient(): AiClient {
  if (process.env.AI_MOCK_MODE === 'true') return new MockAiClient();
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return {
      async complete() {
        throw new Error('AI_API_KEY_MISSING');
      },
    };
  }
  const modelName = process.env.AI_MODEL;
  if (!modelName) throw new Error('AI_MODEL_MISSING');
  return {
    async complete(messages, options) {
      return completeWithAnthropic(messages, apiKey, modelName, options);
    },
  };
}

export async function askModel(
  messages: AiMessage[],
  client: AiClient = createAiClient(),
  options?: AiRequestOptions,
) {
  let lastError: unknown;
  for (let attempt = 0; attempt <= 2; attempt += 1) {
    try {
      return await client.complete(messages, options);
    } catch (error) {
      lastError = error;
      if (
        error instanceof Error &&
        (error.message === 'AI_API_KEY_MISSING' || error.message === 'AI_MODEL_MISSING')
      ) {
        break;
      }
      if (attempt < 2) {
        await new Promise((resolve) => setTimeout(resolve, 400 * (attempt + 1)));
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error('AI_REQUEST_FAILED');
}