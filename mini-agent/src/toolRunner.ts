import type { ToolDefinition } from "./types.js";

export type ToolExecutionResult<TOutput> =
  | {
      success: true;
      output: TOutput;
    }
  | {
      success: false;
      error: string;
    };

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return String(error);
}

export async function executeTool<TInput, TOutput>(
  tool: ToolDefinition<TInput, TOutput>,
  rawInput: unknown,
): Promise<ToolExecutionResult<TOutput>> {
  const validation = tool.inputSchema.safeParse(rawInput);

  if (!validation.success) {
    return {
      success: false,
      error: `Invalid tool arguments: ${JSON.stringify(
        validation.error.issues,
      )}`,
    };
  }

  try {
    const output = await tool.execute(validation.data);

    return {
      success: true,
      output,
    };
  } catch (error: unknown) {
    return {
      success: false,
      error: getErrorMessage(error),
    };
  }
}