import { describe, expect, it } from "vitest";
import {
  clearCompletedTodos,
  completeTodo,
  createTodo,
  deleteTodo,
} from "../src/todo.js";

describe("createTodo", () => {
  it("creates a todo with default fields", () => {
    const todo = createTodo("学习 TypeScript");

    expect(todo.id).toEqual(expect.any(String));
    expect(todo.title).toBe("学习 TypeScript");
    expect(todo.done).toBe(false);
    expect(todo.createdAt).toEqual(expect.any(String));
  });

  it("trims the title", () => {
    const todo = createTodo("  学习 TypeScript  ");

    expect(todo.title).toBe("学习 TypeScript");
  });

  it("rejects an empty title", () => {
    expect(() => createTodo("   ")).toThrow("Todo title cannot be empty.");
  });
});

describe("completeTodo", () => {
  it("marks the matching todo as done", () => {
    const todo = createTodo("学习测试");
    const todos = [todo];

    const completedTodo = completeTodo(todos, todo.id);

    expect(completedTodo.done).toBe(true);
    expect(todos[0]?.done).toBe(true);
  });

  it("throws when the todo does not exist", () => {
    const todos = [createTodo("学习测试")];

    expect(() => completeTodo(todos, "wrong-id")).toThrow(
      "Todo not found: wrong-id",
    );
  });
});


describe("deleteTodo", () => {
  it("deletes the matching todo", () => {
    const firstTodo = createTodo("学习 TypeScript");
    const secondTodo = createTodo("学习 Vitest");
    const todos = [firstTodo, secondTodo];

    const deletedTodo = deleteTodo(todos, firstTodo.id);

    expect(deletedTodo).toBe(firstTodo);
    expect(todos).toEqual([secondTodo]);
  });

  it("throws when the todo does not exist", () => {
    const todos = [createTodo("学习 TypeScript")];

    expect(() => deleteTodo(todos, "wrong-id")).toThrow(
      "Todo not found: wrong-id",
    );
  });
});

describe("clearCompletedTodos", () => {
  it("removes completed todos", () => {
    const completedTodo = createTodo("已完成任务");
    const activeTodo = createTodo("未完成任务");
    completedTodo.done = true;

    const remainingTodos = clearCompletedTodos([
      completedTodo,
      activeTodo,
    ]);

    expect(remainingTodos).toEqual([activeTodo]);
  });

  it("returns all todos when none are completed", () => {
    const firstTodo = createTodo("任务 A");
    const secondTodo = createTodo("任务 B");

    const remainingTodos = clearCompletedTodos([
      firstTodo,
      secondTodo,
    ]);

    expect(remainingTodos).toEqual([firstTodo, secondTodo]);
  });
});