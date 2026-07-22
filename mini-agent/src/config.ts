import "dotenv/config";
import { z } from "zod";

const EnvironmentSchema = z.object({
  OPENAI_API_KEY: z.string().min(1),
  OPENAI_BASE_URL: z
    .string()
    .url()
    .default("https://api.openai.com/v1"),
  OPENAI_MODEL: z.string().min(1),
  SYSTEM_PROMPT: z
    .string()
    .min(1)
    .default("You are a helpful agent. Use tools when necessary."),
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
  const validation = EnvironmentSchema.safeParse(environment);

  if (!validation.success) {
    const details = validation.error.issues
      .map((issue) => {
        const field = issue.path.join(".");
        return `${field}: ${issue.message}`;
      })
      .join("; ");

    throw new Error(`Invalid environment configuration: ${details}`);
  }

  return {
    apiKey: validation.data.OPENAI_API_KEY,
    baseURL: validation.data.OPENAI_BASE_URL,
    model: validation.data.OPENAI_MODEL,
    systemPrompt: validation.data.SYSTEM_PROMPT,
  };
}