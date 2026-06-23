export type TodoStatus = "active" | "completed";

export type TodoFilter = "all" | "active" | "completed";

export type Todo = {
  id: string;
  title: string;
  status: TodoStatus;
};

export type TodoState = {
  todos: Todo[];
};

export type TodoCounts = {
  all: number;
  active: number;
  completed: number;
};

export type TodoStoreResult = {
  ok: boolean;
  state: TodoState;
  error?: string;
};
