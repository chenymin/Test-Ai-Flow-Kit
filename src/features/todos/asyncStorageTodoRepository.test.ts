import assert from "node:assert/strict";
import test from "node:test";
import {
  createAsyncStorageTodoRepository,
  TODO_STORAGE_KEY,
} from "./asyncStorageTodoRepository";
import type { Todo } from "./todoTypes";

type StoredValues = Record<string, string | undefined>;

function createFakeStorage(initialValues: StoredValues = {}) {
  const values = new Map(Object.entries(initialValues));
  const calls: Array<[string, string, string?]> = [];

  return {
    calls,
    storage: {
      async getItem(key: string) {
        calls.push(["getItem", key]);
        return values.get(key) ?? null;
      },
      async setItem(key: string, value: string) {
        calls.push(["setItem", key, value]);
        values.set(key, value);
      },
    },
  };
}

test("saveTodos writes todos to the versioned AsyncStorage key", async () => {
  const fake = createFakeStorage();
  const repository = createAsyncStorageTodoRepository(fake.storage);
  const todos: Todo[] = [
    { id: "todo-1", title: "写测试", status: "active" },
  ];

  const result = await repository.saveTodos(todos);

  assert.equal(result.ok, true);
  assert.deepEqual(fake.calls, [
    ["setItem", TODO_STORAGE_KEY, JSON.stringify(todos)],
  ]);
});

test("loadTodos returns normalized persisted todos", async () => {
  const fake = createFakeStorage({
    [TODO_STORAGE_KEY]: JSON.stringify([
      { id: "todo-1", title: "  有效  ", status: "completed" },
      { id: "todo-2", title: "", status: "active" },
      { id: "todo-3", title: "坏状态", status: "deleted" },
    ]),
  });
  const repository = createAsyncStorageTodoRepository(fake.storage);

  const result = await repository.loadTodos();

  assert.equal(result.ok, true);
  assert.deepEqual(result.todos, [
    { id: "todo-1", title: "有效", status: "completed" },
  ]);
});

test("loadTodos starts empty when nothing is persisted", async () => {
  const fake = createFakeStorage();
  const repository = createAsyncStorageTodoRepository(fake.storage);

  const result = await repository.loadTodos();

  assert.deepEqual(result, { ok: true, todos: [] });
});

test("loadTodos reports non-blocking errors for unreadable storage", async () => {
  const repository = createAsyncStorageTodoRepository({
    async getItem() {
      throw new Error("read failed");
    },
    async setItem() {},
  });

  const result = await repository.loadTodos();

  assert.equal(result.ok, false);
  assert.deepEqual(result.todos, []);
  assert.equal(result.error, "无法读取本地待办数据");
});

test("saveTodos reports non-blocking errors for failed writes", async () => {
  const repository = createAsyncStorageTodoRepository({
    async getItem() {
      return null;
    },
    async setItem() {
      throw new Error("write failed");
    },
  });

  const result = await repository.saveTodos([]);

  assert.deepEqual(result, {
    ok: false,
    error: "无法保存本地待办数据",
  });
});
