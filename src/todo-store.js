export const TODO_STORAGE_KEY = "todo-list:v1";

const ACTIVE = "active";
const COMPLETED = "completed";
const VALID_STATUSES = new Set([ACTIVE, COMPLETED]);

export function createMemoryStorage(initialItems = {}) {
  const items = new Map(Object.entries(initialItems));

  return {
    failReads: false,
    failWrites: false,
    getItem(key) {
      if (this.failReads) {
        throw new Error("read failed");
      }
      return items.has(key) ? items.get(key) : null;
    },
    setItem(key, value) {
      if (this.failWrites) {
        throw new Error("write failed");
      }
      items.set(key, String(value));
    },
    removeItem(key) {
      if (this.failWrites) {
        throw new Error("write failed");
      }
      items.delete(key);
    },
  };
}

export function createBrowserStorageAdapter(storage = globalThis.localStorage) {
  return {
    getItem(key) {
      return storage.getItem(key);
    },
    setItem(key, value) {
      storage.setItem(key, value);
    },
    removeItem(key) {
      storage.removeItem(key);
    },
  };
}

export function createTodoStore({
  storage = createBrowserStorageAdapter(),
  idFactory = createDefaultId,
} = {}) {
  let todos = [];
  let storageError = null;

  try {
    todos = parseTodos(storage.getItem(TODO_STORAGE_KEY));
  } catch {
    todos = [];
    storageError = "Unable to load saved todos";
  }

  function getState() {
    const activeCount = todos.filter((todo) => todo.status === ACTIVE).length;
    const completedCount = todos.filter((todo) => todo.status === COMPLETED).length;

    return {
      todos: todos.map(cloneTodo),
      counts: {
        all: todos.length,
        active: activeCount,
        completed: completedCount,
      },
      listState: todos.length === 0 ? "empty" : "ready",
      storageError,
    };
  }

  function addTodo(rawTitle) {
    const title = normalizeTitle(rawTitle);
    if (!title) {
      return { ok: false, error: "Title is required", state: getState() };
    }

    todos = [...todos, { id: idFactory(), title, status: ACTIVE }];
    return persistResult();
  }

  function completeTodo(id) {
    todos = todos.map((todo) => (
      todo.id === id ? { ...todo, status: COMPLETED } : todo
    ));
    return persistResult();
  }

  function restoreTodo(id) {
    todos = todos.map((todo) => (
      todo.id === id ? { ...todo, status: ACTIVE } : todo
    ));
    return persistResult();
  }

  function deleteTodo(id) {
    todos = todos.filter((todo) => todo.id !== id);
    return persistResult();
  }

  function getVisibleTodos(filter = "all") {
    if (filter === ACTIVE) {
      return todos.filter((todo) => todo.status === ACTIVE).map(cloneTodo);
    }
    if (filter === COMPLETED) {
      return todos.filter((todo) => todo.status === COMPLETED).map(cloneTodo);
    }
    return todos.map(cloneTodo);
  }

  function persistResult() {
    try {
      storage.setItem(TODO_STORAGE_KEY, JSON.stringify(todos));
      storageError = null;
      return { ok: true, state: getState() };
    } catch {
      storageError = "Unable to save changes locally";
      return { ok: true, storageError, state: getState() };
    }
  }

  return {
    getState,
    addTodo,
    completeTodo,
    restoreTodo,
    deleteTodo,
    getVisibleTodos,
  };
}

function createDefaultId() {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }
  return `todo-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function parseTodos(serialized) {
  if (!serialized) {
    return [];
  }

  const parsed = JSON.parse(serialized);
  if (!Array.isArray(parsed)) {
    return [];
  }

  return parsed.filter(isValidTodo).map((todo) => ({
    id: todo.id,
    title: normalizeTitle(todo.title),
    status: todo.status,
  }));
}

function isValidTodo(todo) {
  return (
    todo &&
    typeof todo.id === "string" &&
    Boolean(normalizeTitle(todo.title)) &&
    VALID_STATUSES.has(todo.status)
  );
}

function normalizeTitle(title) {
  return typeof title === "string" ? title.trim() : "";
}

function cloneTodo(todo) {
  return { ...todo };
}
