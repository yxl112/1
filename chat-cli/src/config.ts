import "dotenv/config";
import { z } from "zod";

const EnvironmentSchema = z.object({
  OPENAI_API_KEY: z.string().min(1),
  OPENAI_BASE_URL: z.string().url().default("https://api.openai.com/v1"),
  OPENAI_MODEL: z.string().min(1),
  SYSTEM_PROMPT: z.string().min(1).default("你是一名耐心的 TypeScript 老师。"),
});

export type AppConfig = {
  apiKey: string;
  baseURL: string;
  model: string;
  systemPrompt: string;
};

export function loadConfig(
  environment: NodeJS.ProcessEnv = process.env,
): AppConfig {
  const result = EnvironmentSchema.safeParse(environment);

  if (!result.success) {
    const details = result.error.issues
      .map((issue) => {
        const field = issue.path.join(".");

        return `${field}: ${issue.message}`;
      })
      .join("; ");

    throw new Error(`Invalid environment configuration: ${details}`);
  }

  return {
    apiKey: result.data.OPENAI_API_KEY,
    baseURL: result.data.OPENAI_BASE_URL,
    model: result.data.OPENAI_MODEL,
    systemPrompt: result.data.SYSTEM_PROMPT,
  };
}
