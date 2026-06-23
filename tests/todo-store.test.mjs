import assert from "node:assert/strict";
import test from "node:test";

import {
  createMemoryStorage,
  createTodoStore,
  TODO_STORAGE_KEY,
} from "../src/todo-store.js";

test("starts empty when storage has no todos", () => {
  const store = createTodoStore({ storage: createMemoryStorage() });

  const state = store.getState();

  assert.deepEqual(state.todos, []);
  assert.equal(state.counts.all, 0);
  assert.equal(state.counts.active, 0);
  assert.equal(state.counts.completed, 0);
  assert.equal(state.listState, "empty");
});

test("rejects empty titles without creating a todo", () => {
  const store = createTodoStore({ storage: createMemoryStorage() });

  const result = store.addTodo("   ");

  assert.equal(result.ok, false);
  assert.equal(result.error, "Title is required");
  assert.deepEqual(store.getState().todos, []);
});

test("adds an active todo and persists trimmed title", () => {
  const storage = createMemoryStorage();
  const store = createTodoStore({ storage, idFactory: () => "todo-1" });

  const result = store.addTodo("  Buy milk  ");

  assert.equal(result.ok, true);
  assert.deepEqual(store.getState().todos, [
    { id: "todo-1", title: "Buy milk", status: "active" },
  ]);
  assert.equal(
    storage.getItem(TODO_STORAGE_KEY),
    JSON.stringify([{ id: "todo-1", title: "Buy milk", status: "active" }]),
  );
});

test("completes and restores a todo through explicit status transitions", () => {
  const store = createTodoStore({ storage: createMemoryStorage(), idFactory: () => "todo-1" });
  store.addTodo("Buy milk");

  store.completeTodo("todo-1");
  assert.equal(store.getState().todos[0].status, "completed");
  assert.deepEqual(store.getVisibleTodos("completed").map((todo) => todo.id), ["todo-1"]);
  assert.deepEqual(store.getVisibleTodos("active"), []);

  store.restoreTodo("todo-1");
  assert.equal(store.getState().todos[0].status, "active");
  assert.deepEqual(store.getVisibleTodos("active").map((todo) => todo.id), ["todo-1"]);
});

test("deletes a todo from every filtered view", () => {
  const store = createTodoStore({ storage: createMemoryStorage(), idFactory: () => "todo-1" });
  store.addTodo("Buy milk");

  store.deleteTodo("todo-1");

  assert.deepEqual(store.getState().todos, []);
  assert.deepEqual(store.getVisibleTodos("all"), []);
  assert.deepEqual(store.getVisibleTodos("active"), []);
  assert.deepEqual(store.getVisibleTodos("completed"), []);
});

test("loads valid persisted todos and ignores invalid records", () => {
  const storage = createMemoryStorage({
    [TODO_STORAGE_KEY]: JSON.stringify([
      { id: "todo-1", title: "Buy milk", status: "active" },
      { id: "todo-2", title: "", status: "active" },
      { id: "todo-3", title: "Done", status: "completed" },
      { id: "todo-4", title: "Invalid", status: "deleted" },
    ]),
  });

  const store = createTodoStore({ storage });

  assert.deepEqual(store.getState().todos, [
    { id: "todo-1", title: "Buy milk", status: "active" },
    { id: "todo-3", title: "Done", status: "completed" },
  ]);
});

test("keeps session state and reports storage error when persistence fails", () => {
  const storage = createMemoryStorage();
  storage.failWrites = true;
  const store = createTodoStore({ storage, idFactory: () => "todo-1" });

  const result = store.addTodo("Buy milk");

  assert.equal(result.ok, true);
  assert.equal(result.storageError, "Unable to save changes locally");
  assert.deepEqual(store.getState().todos, [
    { id: "todo-1", title: "Buy milk", status: "active" },
  ]);
  assert.equal(store.getState().storageError, "Unable to save changes locally");
});

test("starts empty and reports storage error when persisted data cannot be read", () => {
  const storage = createMemoryStorage();
  storage.failReads = true;

  const store = createTodoStore({ storage });

  assert.deepEqual(store.getState().todos, []);
  assert.equal(store.getState().storageError, "Unable to load saved todos");
});
