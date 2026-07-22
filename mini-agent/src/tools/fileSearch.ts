import { readdir } from "node:fs/promises";
import {
  join,
  relative,
  resolve,
} from "node:path";
import { z } from "zod";
import type { ToolDefinition } from "../types.js";

const FileSearchInputSchema = z
  .object({
    query: z.string().trim().min(1),
    maxResults: z
      .number()
      .int()
      .min(1)
      .max(20)
      .default(10),
  })
  .strict();

type FileSearchInput = z.infer<
  typeof FileSearchInputSchema
>;

type FileSearchOutput = {
  matches: string[];
  reachedLimit: boolean;
};

const SKIPPED_DIRECTORIES = new Set([
  ".git",
  "node_modules",
  "dist",
  "coverage",
]);

export function createFileSearchTool(
  rootDirectory: string,
): ToolDefinition<FileSearchInput, FileSearchOutput> {
  const absoluteRoot = resolve(rootDirectory);

  return {
    name: "search_files",
    description:
      "Search file names under the configured workspace root.",

    inputSchema: FileSearchInputSchema,

    async execute(input) {
      const matches: string[] = [];
      const normalizedQuery = input.query.toLowerCase();

      async function walk(
        currentDirectory: string,
      ): Promise<void> {
        if (matches.length >= input.maxResults) {
          return;
        }

        const entries = await readdir(currentDirectory, {
          withFileTypes: true,
        });

        for (const entry of entries) {
          if (matches.length >= input.maxResults) {
            break;
          }

          if (
            entry.isDirectory() &&
            SKIPPED_DIRECTORIES.has(entry.name)
          ) {
            continue;
          }

          const fullPath = join(
            currentDirectory,
            entry.name,
          );

          if (
            entry.isFile() &&
            entry.name
              .toLowerCase()
              .includes(normalizedQuery)
          ) {
            matches.push(relative(absoluteRoot, fullPath));
          }

          if (entry.isDirectory()) {
            await walk(fullPath);
          }
        }
      }

      await walk(absoluteRoot);

      return {
        matches,
        reachedLimit:
          matches.length >= input.maxResults,
      };
    },
  };
}