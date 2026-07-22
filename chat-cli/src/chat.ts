import type OpenAI from "openai";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import type { AppConfig } from "./config.js";
import { requestChat } from "./llm.js";
import { addMessage, createChatSession } from "./session.js";
import { loadSessions, saveSession } from "./history.js";
import { getErrorMessage } from "./errors.js";

export async function runChat(
  config: AppConfig,
  client: OpenAI,
  historyFilePath: string,
): Promise<void> {
  const sessions = await loadSessions(historyFilePath);

  const latestSession = sessions.at(-1);

  let session =
    latestSession ?? createChatSession(config.model, config.systemPrompt);

  if (latestSession) {
    console.log(`已恢复历史会话，共 ${latestSession.messages.length} 条消息。`);
  } else {
    console.log("已创建新会话。");
  }

  const terminal = createInterface({
    input: stdin,
    output: stdout,
  });

  try {
    while (true) {
      const userInput = (await terminal.question("你：")).trim();

      if (userInput === "/exit" || userInput === "/quit") {
        console.log("聊天已结束。");
        break;
      }

      if (userInput === "/new") {
        session = createChatSession(config.model, config.systemPrompt);

        try {
          await saveSession(historyFilePath, session);

          console.log(`已创建新会话：${session.id}`);
        } catch (error) {
          console.error(`新会话保存失败：${getErrorMessage(error)}`);
        }

        continue;
      }

      if (!userInput) {
        continue;
      }

      const pendingSession = addMessage(session, {
        role: "user",
        content: userInput,
      });

      try {
        const result = await requestChat(client, pendingSession);

        session = addMessage(pendingSession, result.message);

        try {
          await saveSession(historyFilePath, session);
        } catch (error) {
          console.error(`历史保存失败：${getErrorMessage(error)}`);
        }

        console.log(`AI：${result.message.content}`);

        if (result.usage) {
          console.log(
            `[模型: ${result.model} | 耗时: ${result.elapsedMs}ms | tokens: ${result.usage.totalTokens}]`,
          );
        } else {
          console.log(
            `[模型: ${result.model} | 耗时: ${result.elapsedMs}ms | token 信息不可用]`,
          );
        }
      } catch (error) {
        console.error(`请求失败：${getErrorMessage(error)}`);
      }
    }
  } finally {
    terminal.close();
  }
}
