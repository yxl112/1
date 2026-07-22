import OpenAI from "openai";
import type { AppConfig } from "./config.js";
import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";
import {
  ChatResultSchema,
  type ChatMessage,
  type ChatResult,
  type ChatSession,
} from "./schema.js";

export function createOpenAIClient(config: AppConfig): OpenAI {
  return new OpenAI({
    apiKey: config.apiKey,
    baseURL: config.baseURL,
  });
}

function toOpenAIMessages(
  messages: ChatMessage[],
): ChatCompletionMessageParam[] {
  return messages.map((message) => {
    switch (message.role) {
      case "system":
        return {
          role: "system",
          content: message.content,
        };

      case "user":
        return {
          role: "user",
          content: message.content,
        };

      case "assistant":
        return {
          role: "assistant",
          content: message.content,
        };
    }
  });
}

export async function requestChat(
  client: OpenAI,
  session: ChatSession,
): Promise<ChatResult> {
  const startedAt = Date.now();

  const response = await client.chat.completions.create({
    model: session.model,
    messages: toOpenAIMessages(session.messages),
  });

  const content = response.choices[0]?.message.content;

  if (!content) {
    throw new Error("The model returned no text content.");
  }

  const elapsedMs = Date.now() - startedAt;

  return ChatResultSchema.parse({
    message: {
      role: "assistant",
      content,
    },
    model: response.model,
    usage: response.usage
      ? {
          inputTokens: response.usage.prompt_tokens,
          outputTokens: response.usage.completion_tokens,
          totalTokens: response.usage.total_tokens,
        }
      : null,
    elapsedMs,
  });
}
