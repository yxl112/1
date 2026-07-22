import { describe, expect, it } from "vitest";
import { addMessage, createChatSession } from "../src/session.js";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadSessions, saveSession } from "../src/history.js";

describe("createChatSession", () => {
  it("creates a session with a system message", () => {
    const session = createChatSession(
      "demo-model",
      "你是一名 TypeScript 老师。",
    );

    expect(session.id).toEqual(expect.any(String));
    expect(session.model).toBe("demo-model");
    expect(session.messages).toEqual([
      {
        role: "system",
        content: "你是一名 TypeScript 老师。",
      },
    ]);
    expect(session.updatedAt).toBe(session.createdAt);
  });
});

describe("addMessage", () => {
  it("appends a message without changing the old session", () => {
    const originalSession = createChatSession(
      "demo-model",
      "你是一名 TypeScript 老师。",
    );

    const updatedSession = addMessage(originalSession, {
      role: "user",
      content: "什么是联合类型？",
    });

    expect(updatedSession.messages).toEqual([
      {
        role: "system",
        content: "你是一名 TypeScript 老师。",
      },
      {
        role: "user",
        content: "什么是联合类型？",
      },
    ]);

    expect(originalSession.messages).toHaveLength(1);
    expect(updatedSession).not.toBe(originalSession);
  });
});

describe("session validation", () => {
  it("rejects an empty model name", () => {
    expect(() =>
      createChatSession("   ", "你是一名 TypeScript 老师。"),
    ).toThrow();
  });

  it("rejects an empty message", () => {
    const session = createChatSession(
      "demo-model",
      "你是一名 TypeScript 老师。",
    );

    expect(() =>
      addMessage(session, {
        role: "user",
        content: "",
      }),
    ).toThrow();
  });
});

describe("loadSessions", () => {
  it("returns an empty array when the file does not exist", async () => {
    const directory = await mkdtemp(join(tmpdir(), "chat-cli-"));
    const filePath = join(directory, "chat-history.json");

    try {
      const sessions = await loadSessions(filePath);

      expect(sessions).toEqual([]);
    } finally {
      await rm(directory, {
        recursive: true,
        force: true,
      });
    }
  });
});

describe("saveSession", () => {
  it("inserts and then updates the same session", async () => {
    const directory = await mkdtemp(join(tmpdir(), "chat-cli-"));
    const filePath = join(directory, "chat-history.json");

    try {
      const originalSession = createChatSession(
        "demo-model",
        "你是一名 TypeScript 老师。",
      );

      await saveSession(filePath, originalSession);

      const firstResult = await loadSessions(filePath);

      expect(firstResult).toEqual([originalSession]);

      const updatedSession = addMessage(originalSession, {
        role: "user",
        content: "什么是泛型？",
      });

      await saveSession(filePath, updatedSession);

      const secondResult = await loadSessions(filePath);

      expect(secondResult).toHaveLength(1);
      expect(secondResult[0]?.messages).toHaveLength(2);
    } finally {
      await rm(directory, {
        recursive: true,
        force: true,
      });
    }
  });
});
