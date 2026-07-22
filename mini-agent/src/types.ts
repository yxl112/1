import { z } from "zod";

export type ToolDefinition<TInput, TOutput> = {
  name: string;
  description: string;
  inputSchema: z.ZodType<TInput>;
  execute: (input: TInput) => Promise<TOutput>;
};

export type ToolCallRequest = {
  id: string;
  name: string;
  argumentsJson: string;
};

export type ModelDecision =
  | {
      kind: "final_answer";
      content: string;
    }
  | {
      kind: "tool_calls";
      calls: ToolCallRequest[];
    };