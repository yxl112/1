import type { ToolExecutionResult } from "./toolRunner.js";
import type {
  ModelDecision,
  ToolCallRequest,
} from "./types.js";

export type AgentEvent =
  | {
      event: "run_started";
      userGoal: string;
      maxSteps: number;
    }
  | {
      event: "model_decision";
      step: number;
      decision: ModelDecision;
    }
  | {
      event: "tool_completed";
      step: number;
      call: ToolCallRequest;
      result: ToolExecutionResult<unknown>;
    }
  | {
      event: "run_finished";
      step: number;
      answer: string;
    }
  | {
      event: "run_stopped";
      step: number;
      reason: "max_steps" | "error";
      message: string;
    };

export type AgentLogEntry = AgentEvent & {
  timestamp: string;
};

export class AgentMemory {
    private readonly entries: AgentLogEntry[] = [];
  
    record<TEvent extends AgentEvent>(
      event: TEvent,
    ): void {
      const entry: TEvent & {
        timestamp: string;
      } = {
        ...event,
        timestamp: new Date().toISOString(),
      };
  
      this.entries.push(entry);
    }
  
    getEntries(): readonly AgentLogEntry[] {
      return [...this.entries];
    }
  
    toJSON(): string {
      return JSON.stringify(this.entries, null, 2);
    }
  }