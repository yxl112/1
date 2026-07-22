import { Command } from "commander";
import {
    clearCompletedTodos,
    completeTodo,
    createTodo,
    deleteTodo,
  } from "./todo.js";
import { loadTodos, saveTodos } from "./storage.js";

export function createProgram(filePath = "todos.json"): Command {
  const program = new Command();

  program
    .name("todo")
    .description("命令行 Todo 工具");

  program
    .command("add")
    .description("添加一条任务")
    .argument("<title>", "任务标题")
    .action(async (title: string) => {
      const todos = await loadTodos(filePath);
      const todo = createTodo(title);

      todos.push(todo);
      await saveTodos(filePath, todos);

      console.log(`已添加：${todo.title}`);
    });

  program
    .command("list")
    .description("查看所有任务")
    .action(async () => {
      const todos = await loadTodos(filePath);

      if (todos.length === 0) {
        console.log("暂无任务");
        return;
      }

      for (const todo of todos) {
        const mark = todo.done ? "x" : " ";
        console.log(`[${mark}] ${todo.title} (${todo.id})`);
      }
    });

  program
    .command("done")
    .description("完成一条任务")
    .argument("<id>", "任务 ID")
    .action(async (id: string) => {
      const todos = await loadTodos(filePath);
      const completedTodo = completeTodo(todos, id);

      await saveTodos(filePath, todos);

      console.log(`已完成：${completedTodo.title}`);
    });

  program
    .command("delete")
    .description("删除一条任务")
    .argument("<id>", "任务 ID")
    .action(async (id: string) => {
      const todos = await loadTodos(filePath);
      const deletedTodo = deleteTodo(todos, id);

      await saveTodos(filePath, todos);

      console.log(`已删除：${deletedTodo.title}`);
    });

  program
    .command("clear")
    .description("清理所有已完成任务")
    .action(async () => {
      const todos = await loadTodos(filePath);
      const remainingTodos = clearCompletedTodos(todos);
      const removedCount = todos.length - remainingTodos.length;

      await saveTodos(filePath, remainingTodos);

      console.log(`已清理 ${removedCount} 条任务`);
    });
    
  return program;
}