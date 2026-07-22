import { z } from "zod";
import type { ToolDefinition } from "../types.js";

const CurrentTimeInputSchema = z.object({}).strict();

type CurrentTimeInput = z.infer<typeof CurrentTimeInputSchema>;

type CurrentTimeOutput = {
  iso: string;
  local: string;
  timezone: string;
};

export const currentTimeTool: ToolDefinition<
  CurrentTimeInput,
  CurrentTimeOutput
> = {
  name: "current_time",
  description: "Get the current date, time, and system timezone.",
  inputSchema: CurrentTimeInputSchema,

  async execute() {
    const now = new Date();

    return {
      iso: now.toISOString(),
      local: now.toLocaleString(),
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    };
  },
};
