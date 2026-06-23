import type { Todo } from "./todoTypes";

export type LoadTodosResult = {
  ok: boolean;
  todos: Todo[];
  error?: string;
};

export type SaveTodosResult = {
  ok: boolean;
  error?: string;
};

export type TodoRepository = {
  loadTodos(): Promise<LoadTodosResult>;
  saveTodos(todos: Todo[]): Promise<SaveTodosResult>;
};
