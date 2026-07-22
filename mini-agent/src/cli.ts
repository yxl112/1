import { createInterface } from "node:readline/promises";
import {
  stdin,
  stdout,
} from "node:process";
import { getErrorMessage } from "./errors.js";

export type GoalHandler = (
  userGoal: string,
) => Promise<void>;

export async function runCli(
  handleGoal: GoalHandler,
): Promise<void> {
  const terminal = createInterface({
    input: stdin,
    output: stdout,
  });

  try {
    while (true) {
      const userInput = (
        await terminal.question("Goal: ")
      ).trim();

      if (
        userInput === "/exit" ||
        userInput === "/quit"
      ) {
        console.log("Mini Agent stopped.");
        break;
      }

      if (!userInput) {
        continue;
      }

      try {
        await handleGoal(userInput);
      } catch (error: unknown) {
        console.error(
          "Agent failed:",
          getErrorMessage(error),
        );
      }
    }
  } finally {
    terminal.close();
  }
}