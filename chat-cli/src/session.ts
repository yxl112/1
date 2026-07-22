import { randomUUID } from "node:crypto";
import {
  ChatSessionSchema,
  type ChatMessage,
  type ChatSession,
} from "./schema.js";

export function createChatSession(
  model: string,
  systemPrompt: string,
): ChatSession {
  const now = new Date().toISOString();

  return ChatSessionSchema.parse({
    id: randomUUID(),
    model: model.trim(),
    messages: [
      {
        role: "system",
        content: systemPrompt.trim(),
      },
    ],
    createdAt: now,
    updatedAt: now,
  });
}

export function addMessage(
  session: ChatSession,
  message: ChatMessage,
): ChatSession {
  const updatedSession = {
    ...session,
    messages: [...session.messages, message],
    updatedAt: new Date().toISOString(),
  };

  return ChatSessionSchema.parse(updatedSession);
}
