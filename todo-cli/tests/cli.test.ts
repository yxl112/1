import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { createProgram } from "../src/cli.js";
import { createTodo } from "../src/todo.js";
import { loadTodos, saveTodos } from "../src/storage.js";


describe("add command", () => {
  it("adds and saves a todo", async () => {
    const directory = await mkdtemp(join(tmpdir(), "todo-cli-"));
    const filePath = join(directory, "todos.json");

    try {
      const program = createProgram(filePath);

      await program.parseAsync([
        "node",
        "todo",
        "add",
        "学习 Commander",
      ]);

      const todos = await loadTodos(filePath);

      expect(todos).toHaveLength(1);
      expect(todos[0]?.title).toBe("学习 Commander");
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });
});

describe("list command", () => {
    it("prints all todos", async () => {
      const directory = await mkdtemp(join(tmpdir(), "todo-cli-"));
      const filePath = join(directory, "todos.json");
  
      const activeTodo = createTodo("未完成任务");
      const completedTodo = createTodo("已完成任务");
      completedTodo.done = true;
  
      await saveTodos(filePath, [activeTodo, completedTodo]);
  
      const log = vi
        .spyOn(console, "log")
        .mockImplementation(() => {});
  
      try {
        const program = createProgram(filePath);
  
        await program.parseAsync(["list"], { from: "user" });
  
        expect(log).toHaveBeenCalledWith(
          `[ ] ${activeTodo.title} (${activeTodo.id})`,
        );
  
        expect(log).toHaveBeenCalledWith(
          `[x] ${completedTodo.title} (${completedTodo.id})`,
        );
      } finally {
        log.mockRestore();
        await rm(directory, { recursive: true, force: true });
      }
    });
  });

  describe("done command", () => {
    it("marks and saves a todo as completed", async () => {
      const directory = await mkdtemp(join(tmpdir(), "todo-cli-"));
      const filePath = join(directory, "todos.json");
      const todo = createTodo("完成 CLI 测试");
  
      await saveTodos(filePath, [todo]);
  
      const log = vi
        .spyOn(console, "log")
        .mockImplementation(() => {});
  
      try {
        const program = createProgram(filePath);
  
        await program.parseAsync(
          ["done", todo.id],
          { from: "user" },
        );
  
        const savedTodos = await loadTodos(filePath);
  
        expect(savedTodos[0]?.done).toBe(true);
        expect(log).toHaveBeenCalledWith(
          `已完成：${todo.title}`,
        );
      } finally {
        log.mockRestore();
        await rm(directory, { recursive: true, force: true });
      }
    });
  });

  describe("delete command", () => {
    it("deletes and saves the matching todo", async () => {
      const directory = await mkdtemp(join(tmpdir(), "todo-cli-"));
      const filePath = join(directory, "todos.json");
  
      const deletedTodo = createTodo("要删除的任务");
      const remainingTodo = createTodo("要保留的任务");
  
      await saveTodos(filePath, [deletedTodo, remainingTodo]);
  
      const log = vi
        .spyOn(console, "log")
        .mockImplementation(() => {});
  
      try {
        const program = createProgram(filePath);
  
        await program.parseAsync(
          ["delete", deletedTodo.id],
          { from: "user" },
        );
  
        const savedTodos = await loadTodos(filePath);
  
        expect(savedTodos).toHaveLength(1);
        expect(savedTodos[0]?.id).toBe(remainingTodo.id);
        expect(log).toHaveBeenCalledWith(
          `已删除：${deletedTodo.title}`,
        );
      } finally {
        log.mockRestore();
        await rm(directory, { recursive: true, force: true });
      }
    });
  });