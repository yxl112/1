import { z } from "zod";

export const ChatRoleSchema = z.enum(["system", "user", "assistant"]);

export const ChatMessageSchema = z.object({
  role: ChatRoleSchema,
  content: z.string().min(1),
});

export type ChatRole = z.infer<typeof ChatRoleSchema>;
export type ChatMessage = z.infer<typeof ChatMessageSchema>;

export const ChatSessionSchema = z.object({
  id: z.string().uuid(),
  model: z.string().min(1),
  messages: z.array(ChatMessageSchema),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type ChatSession = z.infer<typeof ChatSessionSchema>;

export const AssistantMessageSchema = ChatMessageSchema.extend({
  role: z.literal("assistant"),
});

export const TokenUsageSchema = z.object({
  inputTokens: z.number().int().nonnegative(),
  outputTokens: z.number().int().nonnegative(),
  totalTokens: z.number().int().nonnegative(),
});

export const ChatResultSchema = z.object({
  message: AssistantMessageSchema,
  model: z.string().min(1),
  usage: TokenUsageSchema.nullable(),
  elapsedMs: z.number().nonnegative(),
});

export type AssistantMessage = z.infer<typeof AssistantMessageSchema>;

export type TokenUsage = z.infer<typeof TokenUsageSchema>;

export type ChatResult = z.infer<typeof ChatResultSchema>;
