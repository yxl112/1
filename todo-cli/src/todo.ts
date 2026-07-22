import { Todo } from "./schema.js";

export function createTodo(title: string): Todo {

    const trimmedTitle = title.trim();

    if(!trimmedTitle){
        throw new Error("Todo title cannot be empty.");
    }

    return{
        id:crypto.randomUUID(),
        title:trimmedTitle,
        done:false,
        createdAt:new Date().toISOString(),
    };
}

export function completeTodo(todos: Todo[], id: string): Todo {
    const todo = todos.find((item) => item.id === id);
  
    if (!todo) {
      throw new Error(`Todo not found: ${id}`);
    }
  
    todo.done = true;
    return todo;
  }

  export function deleteTodo(todos: Todo[], id: string): Todo {
    const index = todos.findIndex((item) => item.id === id);
  
    if (index === -1) {
      throw new Error(`Todo not found: ${id}`);
    }
  
    const deletedTodo = todos[index];
    todos.splice(index, 1);
  
    return deletedTodo;
  }

  export function clearCompletedTodos(todos: Todo[]): Todo[] {
    return todos.filter((todo) => !todo.done);
  }