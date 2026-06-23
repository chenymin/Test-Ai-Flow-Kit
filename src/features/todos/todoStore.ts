import type {
  Todo,
  TodoCounts,
  TodoFilter,
  TodoState,
  TodoStoreResult,
} from "./todoTypes";

export const EMPTY_TITLE_ERROR = "待办内容不能为空";

const validStatuses = new Set(["active", "completed"]);

export function createTodoState(todos: Todo[] = []): TodoState {
  return {
    todos: normalizeTodos(todos),
  };
}

export function addTodo(
  state: TodoState,
  title: string,
  id = createTodoId(),
): TodoStoreResult {
  const normalizedTitle = normalizeTitle(title);

  if (!normalizedTitle) {
    return {
      ok: false,
      state,
      error: EMPTY_TITLE_ERROR,
    };
  }

  return {
    ok: true,
    state: {
      todos: [
        ...state.todos,
        { id, title: normalizedTitle, status: "active" },
      ],
    },
  };
}

export function completeTodo(state: TodoState, id: string): TodoStoreResult {
  return transitionTodo(state, id, "completed");
}

export function restoreTodo(state: TodoState, id: string): TodoStoreResult {
  return transitionTodo(state, id, "active");
}

export function deleteTodo(state: TodoState, id: string): TodoStoreResult {
  if (!state.todos.some((todo) => todo.id === id)) {
    return { ok: true, state };
  }

  return {
    ok: true,
    state: {
      todos: state.todos.filter((todo) => todo.id !== id),
    },
  };
}

export function selectTodos(state: TodoState, filter: TodoFilter): Todo[] {
  if (filter === "all") {
    return [...state.todos];
  }

  return state.todos.filter((todo) => todo.status === filter);
}

export function getTodoCounts(state: TodoState): TodoCounts {
  const completed = state.todos.filter(
    (todo) => todo.status === "completed",
  ).length;
  const all = state.todos.length;

  return {
    all,
    active: all - completed,
    completed,
  };
}

export function normalizeTodos(value: unknown): Todo[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.reduce<Todo[]>((todos, candidate) => {
    const todo = normalizeTodo(candidate);
    return todo ? [...todos, todo] : todos;
  }, []);
}

function transitionTodo(
  state: TodoState,
  id: string,
  status: Todo["status"],
): TodoStoreResult {
  if (!state.todos.some((todo) => todo.id === id)) {
    return { ok: true, state };
  }

  return {
    ok: true,
    state: {
      todos: state.todos.map((todo) =>
        todo.id === id ? { ...todo, status } : todo,
      ),
    },
  };
}

function normalizeTodo(candidate: unknown): Todo | undefined {
  if (!candidate || typeof candidate !== "object") {
    return undefined;
  }

  const record = candidate as Record<string, unknown>;
  const id = normalizeTitle(record.id);
  const title = normalizeTitle(record.title);
  const status = record.status;

  if (!id || !title || typeof status !== "string" || !validStatuses.has(status)) {
    return undefined;
  }

  return {
    id,
    title,
    status: status as Todo["status"],
  };
}

function normalizeTitle(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function createTodoId(): string {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }

  return `todo-${Date.now()}`;
}
