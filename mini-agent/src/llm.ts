import OpenAI from "openai";
import type { AppConfig } from "./config.js";
import type {
    ChatCompletionMessageParam,
    ChatCompletionTool,
  } from "openai/resources/chat/completions";
  import type {
    ModelDecision,
    ToolCallRequest,
  } from "./types.js";

export function createOpenAIClient(config: AppConfig): OpenAI {
  return new OpenAI({
    apiKey: config.apiKey,
    baseURL: config.baseURL,
  });
}

export async function requestText(
    client: OpenAI,
    config: AppConfig,
    userInput: string,
  ): Promise<string> {
    if (!userInput.trim()) {
      throw new Error("User input cannot be empty.");
    }
  
    const response = await client.chat.completions.create({
      model: config.model,
      messages: [
        {
          role: "system",
          content: config.systemPrompt,
        },
        {
          role: "user",
          content: userInput,
        },
      ],
    });
  
    const content = response.choices[0]?.message.content;
  
    if (!content) {
      throw new Error("The model returned no text content.");
    }
  
    return content;
  }


export async function requestModelDecision(
  client: OpenAI,
  config: AppConfig,
  messages: ChatCompletionMessageParam[],
  tools: ChatCompletionTool[],
): Promise<ModelDecision> {
  const response = await client.chat.completions.create({
    model: config.model,
    messages,
    tools,
    tool_choice: "auto",
  });

  const message = response.choices[0]?.message;

  if (!message) {
    throw new Error("The model returned no message.");
  }

  const calls: ToolCallRequest[] = [];

  for (const toolCall of message.tool_calls ?? []) {
    if (toolCall.type !== "function") {
      continue;
    }

    calls.push({
      id: toolCall.id,
      name: toolCall.function.name,
      argumentsJson: toolCall.function.arguments,
    });
  }

  if (calls.length > 0) {
    return {
      kind: "tool_calls",
      calls,
    };
  }

  const content = message.content?.trim();

  if (!content) {
    throw new Error(
      "The model returned neither tool calls nor text.",
    );
  }

  return {
    kind: "final_answer",
    content,
  };
}

  