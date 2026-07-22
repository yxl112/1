import { calculatorTool } from "./tools.js";

async function main(): Promise<void> {
  const rawInput: unknown = {
    left: 12,
    operation: "multiply",
    right: 3,
  };

  const validation = calculatorTool.inputSchema.safeParse(rawInput);

  if (!validation.success) {
    console.error(
      "Invalid tool arguments:",
      JSON.stringify(validation.error.issues, null, 2),
    );
    return;
  }

  const result = await calculatorTool.execute(validation.data);

  console.log(result);
}

main().catch((error: unknown) => {
  console.error("Program failed:", error);
  process.exitCode = 1;
});