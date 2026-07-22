import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";
import type { ToolExecutionResult } from "./toolRunner.js";
import type { ToolRegistry } from "./toolRegistry.js";
import type { ToolCallRequest } from "./types.js";
import type OpenAI from "openai";
import type { AppConfig } from "./config.js";
import { requestModelDecision } from "./llm.js";
import type { AgentMemory } from "./memory.js";
import { getErrorMessage } from "./errors.js";


type ExecutedToolCall = {
  message: ChatCompletionMessageParam;
  result: ToolExecutionResult<unknown>;
};

function createAssistantToolCallMessage(
  calls: ToolCallRequest[],
): ChatCompletionMessageParam {
  return {
    role: "assistant",
    content: null,
    tool_calls: calls.map((call) => ({
      id: call.id,
      type: "function" as const,
      function: {
        name: call.name,
        arguments: call.argumentsJson,
      },
    })),
  };
}

async function executeRequestedTool(
  registry: ToolRegistry,
  call: ToolCallRequest,
): Promise<ExecutedToolCall> {
  let result: ToolExecutionResult<unknown>;

  try {
    const rawInput: unknown = JSON.parse(
      call.argumentsJson,
    );

    result = await registry.execute(
      call.name,
      rawInput,
    );
  } catch (error: unknown) {
    const message = getErrorMessage(error);

    result = {
      success: false,
      error: `Invalid JSON arguments: ${message}`,
    };
  }

  return {
    result,
    message: {
      role: "tool",
      tool_call_id: call.id,
      content: JSON.stringify(result),
    },
  };
}

export async function runAgent(
  client: OpenAI,
  config: AppConfig,
  registry: ToolRegistry,
  memory: AgentMemory,
  userGoal: string,
  maxSteps = 8,
): Promise<string> {
  if (!userGoal.trim()) {
    throw new Error("User goal cannot be empty.");
  }

  if (!Number.isInteger(maxSteps) || maxSteps < 1) {
    throw new Error("maxSteps must be a positive integer.");
  }

  memory.record({
    event: "run_started",
    userGoal,
    maxSteps,
  });

  const messages: ChatCompletionMessageParam[] = [
    {
      role: "system",
      content: config.systemPrompt,
    },
    {
      role: "user",
      content: userGoal,
    },
  ];

  console.log(`User goal: ${userGoal}`);

  let currentStep = 0;

try {
  for (let step = 1; step <= maxSteps; step += 1) {
    currentStep = step;

    console.log(`Agent step: ${step}/${maxSteps}`);

    const decision = await requestModelDecision(
      client,
      config,
      messages,
      registry.toOpenAITools(),
    );

    memory.record({
      event: "model_decision",
      step,
      decision,
    });

    if (decision.kind === "final_answer") {
      memory.record({
        event: "run_finished",
        step,
        answer: decision.content,
      });

      console.log("Model produced a final answer.");
      return decision.content;
    }

    console.log(
      `Model requested ${decision.calls.length} tool call(s).`,
    );

    messages.push(
      createAssistantToolCallMessage(decision.calls),
    );

    for (const call of decision.calls) {
      console.log(`Executing tool: ${call.name}`);
      console.log(`Arguments: ${call.argumentsJson}`);

      const executed = await executeRequestedTool(
        registry,
        call,
      );

      memory.record({
        event: "tool_completed",
        step,
        call,
        result: executed.result,
      });

      messages.push(executed.message);

      console.dir(executed.result, {
        depth: null,
      });
    }
  }
} catch (error: unknown) {
  const message = getErrorMessage(error);

  memory.record({
    event: "run_stopped",
    step: currentStep,
    reason: "error",
    message,
  });

  throw error;
}

const message =
  `Agent stopped after reaching the maximum of ${maxSteps} steps.`;

memory.record({
  event: "run_stopped",
  step: maxSteps,
  reason: "max_steps",
  message,
});

throw new Error(message);
}