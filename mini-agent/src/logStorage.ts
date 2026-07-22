import {
    mkdir,
    writeFile,
  } from "node:fs/promises";
  import { dirname } from "node:path";
  import type { AgentLogEntry } from "./memory.js";
  
  export async function saveAgentLog(
    filePath: string,
    entries: readonly AgentLogEntry[],
  ): Promise<void> {
    await mkdir(dirname(filePath), {
      recursive: true,
    });
  
    const json = JSON.stringify(entries, null, 2);
  
    await writeFile(filePath, json, "utf8");
  }