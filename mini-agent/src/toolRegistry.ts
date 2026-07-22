import type { ToolDefinition } from "./types.js";
import {
  executeTool,
  type ToolExecutionResult,
} from "./toolRunner.js";
import { z } from "zod";
import type { ChatCompletionTool } from "openai/resources/chat/completions";

type RegisteredTool = {
  name: string;
  description: string;
  modelDefinition: ChatCompletionTool;
  run: (rawInput: unknown) => Promise<ToolExecutionResult<unknown>>;
};

type ToolSummary = Pick<RegisteredTool, "name" | "description">;

export class ToolRegistry {
  private readonly tools = new Map<string, RegisteredTool>();

  register<TInput, TOutput>(
    tool: ToolDefinition<TInput, TOutput>,
  ): void {
    if (this.tools.has(tool.name)) {
      throw new Error(`Tool already registered: ${tool.name}`);
    }

    this.tools.set(tool.name, {
        name: tool.name,
        description: tool.description,
      
        modelDefinition: {
          type: "function",
          function: {
            name: tool.name,
            description: tool.description,
            parameters: z.toJSONSchema(tool.inputSchema),
          },
        },
      
        run: (rawInput) => executeTool(tool, rawInput),
      });
  }

  async execute(
    name: string,
    rawInput: unknown,
  ): Promise<ToolExecutionResult<unknown>> {
    const tool = this.tools.get(name);

    if (!tool) {
      return {
        success: false,
        error: `Unknown tool: ${name}`,
      };
    }

    return tool.run(rawInput);
  }

  list(): ToolSummary[] {
    return Array.from(this.tools.values(), ({ name, description }) => ({
      name,
      description,
    }));
  }
  
  toOpenAITools(): ChatCompletionTool[] {
    return Array.from(
      this.tools.values(),
      (tool) => tool.modelDefinition,
    );
  }
}