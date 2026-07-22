import { JsonStore } from "json-db";
import { ChatSessionSchema, type ChatSession } from "./schema.js";

function createHistoryStore(filePath: string): JsonStore<ChatSession> {
  return new JsonStore({
    filePath,
    schema: ChatSessionSchema,
  });
}

export async function loadSessions(filePath: string): Promise<ChatSession[]> {
  const store = createHistoryStore(filePath);
  const sessions = await store.readAll();

  return sessions;
}

export async function saveSession(
  filePath: string,
  session: ChatSession,
): Promise<ChatSession> {
  const store = createHistoryStore(filePath);
  const existingSession = await store.findById(session.id);

  if (existingSession === null) {
    return store.insert(session);
  }

  const { id, ...changes } = session;

  return store.update(id, changes);
}
