import { JsonStore } from "json-db";
import { TodoSchema, type Todo } from "./schema.js";

function createTodoStore(
  filePath: string,
): JsonStore<Todo> {
  return new JsonStore({
    filePath,
    schema: TodoSchema,
  });
}

export async function loadTodos(
  filePath: string,
): Promise<Todo[]> {
  return createTodoStore(filePath).readAll();
}

export async function saveTodos(
  filePath: string,
  todos: Todo[],
): Promise<void> {
  await createTodoStore(filePath).writeAll(todos);
}