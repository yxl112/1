import { describe, expect, it } from "vitest";
import { loadConfig } from "../src/config.js";

describe("loadConfig", () => {
  it("loads valid environment variables", () => {
    const config = loadConfig({
      OPENAI_API_KEY: "test-key",
      OPENAI_BASE_URL: "https://example.com/v1",
      OPENAI_MODEL: "test-model",
      SYSTEM_PROMPT: "你是一名测试助手。",
    });

    expect(config).toEqual({
      apiKey: "test-key",
      baseURL: "https://example.com/v1",
      model: "test-model",
      systemPrompt: "你是一名测试助手。",
    });
  });

  it("uses the default base URL", () => {
    const config = loadConfig({
      OPENAI_API_KEY: "test-key",
      OPENAI_MODEL: "test-model",
    });

    expect(config.baseURL).toBe("https://api.openai.com/v1");
  });

  it("rejects a missing API key", () => {
    expect(() =>
      loadConfig({
        OPENAI_MODEL: "test-model",
      }),
    ).toThrow("OPENAI_API_KEY");
  });
});
