import { z } from "zod";
import type { ToolDefinition } from "../types.js";

const MockPageUrlSchema = z.enum([
    "https://example.com/agent-loop",
    "https://example.com/tool-safety",
  ]);
  
  type MockPageUrl = z.infer<typeof MockPageUrlSchema>;
  
  type MockPage = {
    title: string;
    summary: string;
  };
  
  const MOCK_PAGES: Record<MockPageUrl, MockPage> = {
    "https://example.com/agent-loop": {
      title: "Understanding the Agent Loop",
      summary:
        "An agent repeatedly asks a model for a decision, executes requested tools, returns their results, and stops when a final answer is produced.",
    },
    "https://example.com/tool-safety": {
      title: "Tool Safety",
      summary:
        "Tool inputs should be validated, permissions should be restricted, failures should be returned clearly, and every agent loop should have a maximum step limit.",
    },
  };
  
  const MockWebSummaryInputSchema = z
    .object({
      url: MockPageUrlSchema,
    })
    .strict();
  
  type MockWebSummaryInput = z.infer<
    typeof MockWebSummaryInputSchema
  >;
  
  type MockWebSummaryOutput = {
    url: MockPageUrl;
    title: string;
    summary: string;
  };
  
  export const mockWebSummaryTool: ToolDefinition<
    MockWebSummaryInput,
    MockWebSummaryOutput
  > = {
    name: "mock_web_summary",
    description:
      "Return a mock summary for one of the supported example URLs.",
  
    inputSchema: MockWebSummaryInputSchema,
  
    async execute(input) {
      const page = MOCK_PAGES[input.url];
  
      return {
        url: input.url,
        title: page.title,
        summary: page.summary,
      };
    },
  };