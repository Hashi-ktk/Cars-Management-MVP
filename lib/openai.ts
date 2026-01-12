import OpenAI from 'openai';

let openaiClient: OpenAI | null = null;

export function getOpenAIClient(): OpenAI {
  if (!openaiClient) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error('OPENAI_API_KEY is not set in environment variables');
    }
    openaiClient = new OpenAI({ apiKey });
  }
  return openaiClient;
}

// Generate embeddings for text
export async function generateEmbedding(text: string): Promise<number[]> {
  const client = getOpenAIClient();
  const response = await client.embeddings.create({
    model: 'text-embedding-3-small',
    input: text,
  });
  return response.data[0].embedding;
}

// Generate embeddings for multiple texts
export async function generateEmbeddings(texts: string[]): Promise<number[][]> {
  const client = getOpenAIClient();
  const response = await client.embeddings.create({
    model: 'text-embedding-3-small',
    input: texts,
  });
  return response.data.map((d) => d.embedding);
}

// Chat completion with context
export async function chatWithContext(
  query: string,
  context: { page: number; text: string }[],
  history: { role: 'user' | 'assistant'; content: string }[]
): Promise<string> {
  const client = getOpenAIClient();

  // Build context string
  const contextStr = context
    .map((c) => `[Page ${c.page}]: ${c.text}`)
    .join('\n\n');

  const systemPrompt = `You are a helpful document assistant. Answer questions based on the provided document context.
When answering, cite the page numbers you found the information on.
If the answer is not in the context, say so clearly.

Document Context:
${contextStr}`;

  const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
    { role: 'system', content: systemPrompt },
    ...history.map((h) => ({
      role: h.role as 'user' | 'assistant',
      content: h.content,
    })),
    { role: 'user', content: query },
  ];

  const response = await client.chat.completions.create({
    model: 'gpt-4o',
    messages,
    temperature: 0.7,
    max_tokens: 1000,
  });

  return response.choices[0]?.message?.content || 'No response generated.';
}
