import { runAgent } from "./agent.js";
import { loadConfig } from "./config.js";
import { createOpenAIClient } from "./llm.js";
import { ToolRegistry } from "./toolRegistry.js";
import {
  calculatorTool,
  createFileSearchTool,
  currentTimeTool,
  mockWebSummaryTool,
} from "./tools/index.js";
import { AgentMemory } from "./memory.js";
import { getErrorMessage } from "./errors.js";
import { join } from "node:path";
import { saveAgentLog } from "./logStorage.js";
import { runCli } from "./cli.js";

async function main(): Promise<void> {
  const config = loadConfig();
  const client = createOpenAIClient(config);
  const fileSearchTool = createFileSearchTool(
    process.cwd(),
  );
  const registry = new ToolRegistry();

  
  registry.register(calculatorTool);
  registry.register(currentTimeTool);
  registry.register(mockWebSummaryTool);
  registry.register(fileSearchTool);

  await runCli(async (userGoal) => {
    const memory = new AgentMemory();
  
    const logFilePath = join(
      process.cwd(),
      "logs",
      `agent-${Date.now()}.json`,
    );
  
    try {
      const finalAnswer = await runAgent(
        client,
        config,
        registry,
        memory,
        userGoal,
        8,
      );
  
      console.log("Final answer:", finalAnswer);
    } finally {
      console.log("Agent log:");
      console.log(memory.toJSON());
  
      try {
        await saveAgentLog(
          logFilePath,
          memory.getEntries(),
        );
  
        console.log(
          `Agent log saved to: ${logFilePath}`,
        );
      } catch (error: unknown) {
        console.error(
          "Failed to save agent log:",
          getErrorMessage(error),
        );
      }
    }
  });
}

main().catch((error: unknown) => {
  console.error(
    "Program failed:",
    getErrorMessage(error),
  );

  process.exitCode = 1;
});