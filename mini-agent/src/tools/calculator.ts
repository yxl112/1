import { z } from "zod";
import type { ToolDefinition } from "../types.js";

const CalculatorInputSchema = z
  .object({
    left: z.number(),
    operation: z.enum([
      "add",
      "subtract",
      "multiply",
      "divide",
    ]),
    right: z.number(),
  })
  .strict();

type CalculatorInput = z.infer<
  typeof CalculatorInputSchema
>;

type CalculatorOutput = {
  value: number;
};

export const calculatorTool: ToolDefinition<
  CalculatorInput,
  CalculatorOutput
> = {
  name: "calculator",
  description:
    "Perform addition, subtraction, multiplication, or division on two numbers.",

  inputSchema: CalculatorInputSchema,

  async execute(input) {
    switch (input.operation) {
      case "add":
        return {
          value: input.left + input.right,
        };

      case "subtract":
        return {
          value: input.left - input.right,
        };

      case "multiply":
        return {
          value: input.left * input.right,
        };

      case "divide":
        if (input.right === 0) {
          throw new Error("Cannot divide by zero.");
        }

        return {
          value: input.left / input.right,
        };

      default: {
        const unexpectedOperation: never =
          input.operation;

        throw new Error(
          `Unsupported operation: ${unexpectedOperation}`,
        );
      }
    }
  },
};