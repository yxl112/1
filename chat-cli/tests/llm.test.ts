import type { ChatCompletion } from "openai/resources/chat/completions";
import { describe, expect, it, vi } from "vitest";
import { createOpenAIClient, requestChat } from "../src/llm.js";
import { createChatSession } from "../src/session.js";

describe("requestChat", () => {
  it("converts the SDK response into ChatResult", async () => {
    const client = createOpenAIClient({
      apiKey: "test-key",
      baseURL: "https://example.com/v1",
      model: "test-model",
      systemPrompt: "你是一名 TypeScript 老师。",
    });

    const fakeResponse: ChatCompletion = {
      id: "chatcmpl-test",
      object: "chat.completion",
      created: 0,
      model: "test-model",
      choices: [
        {
          index: 0,
          finish_reason: "stop",
          logprobs: null,
          message: {
            role: "assistant",
            content: "这是测试回答。",
            refusal: null,
          },
        },
      ],
      usage: {
        prompt_tokens: 10,
        completion_tokens: 5,
        total_tokens: 15,
      },
    };

    const createMock = vi
      .spyOn(client.chat.completions, "create")
      .mockResolvedValue(fakeResponse);

    const session = createChatSession(
      "test-model",
      "你是一名 TypeScript 老师。",
    );

    const result = await requestChat(client, session);

    expect(createMock).toHaveBeenCalledWith({
      model: "test-model",
      messages: [
        {
          role: "system",
          content: "你是一名 TypeScript 老师。",
        },
      ],
    });

    expect(result).toEqual({
      message: {
        role: "assistant",
        content: "这是测试回答。",
      },
      model: "test-model",
      usage: {
        inputTokens: 10,
        outputTokens: 5,
        totalTokens: 15,
      },
      elapsedMs: expect.any(Number),
    });
  });
});

it("throws when the model returns no text", async () => {
  const client = createOpenAIClient({
    apiKey: "test-key",
    baseURL: "https://example.com/v1",
    model: "test-model",
    systemPrompt: "你是一名测试助手。",
  });

  const fakeResponse: ChatCompletion = {
    id: "chatcmpl-empty",
    object: "chat.completion",
    created: 0,
    model: "test-model",
    choices: [],
  };

  vi.spyOn(client.chat.completions, "create").mockResolvedValue(fakeResponse);

  const session = createChatSession("test-model", "你是一名测试助手。");

  await expect(requestChat(client, session)).rejects.toThrow(
    "The model returned no text content.",
  );
});
