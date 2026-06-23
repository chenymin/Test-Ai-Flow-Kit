import assert from "node:assert/strict";
import test from "node:test";
import {
  addTodo,
  completeTodo,
  createTodoState,
  deleteTodo,
  getTodoCounts,
  normalizeTodos,
  restoreTodo,
  selectTodos,
} from "./todoStore";

test("addTodo rejects blank titles without changing state", () => {
  const state = createTodoState();

  const result = addTodo(state, "   ");

  assert.equal(result.ok, false);
  assert.equal(result.error, "待办内容不能为空");
  assert.deepEqual(result.state.todos, []);
});

test("addTodo trims input and creates active todos", () => {
  const state = createTodoState();

  const result = addTodo(state, "  买牛奶  ", "todo-1");

  assert.equal(result.ok, true);
  assert.deepEqual(result.state.todos, [
    { id: "todo-1", title: "买牛奶", status: "active" },
  ]);
});

test("completeTodo and restoreTodo are idempotent state transitions", () => {
  const added = addTodo(createTodoState(), "写测试", "todo-1").state;

  const completed = completeTodo(added, "todo-1").state;
  const completedAgain = completeTodo(completed, "todo-1").state;
  const restored = restoreTodo(completedAgain, "todo-1").state;

  assert.equal(completed.todos[0]?.status, "completed");
  assert.deepEqual(completedAgain, completed);
  assert.equal(restored.todos[0]?.status, "active");
});

test("deleteTodo removes a todo from all filtered views", () => {
  const state = addTodo(createTodoState(), "要删除", "todo-1").state;
  const deleted = deleteTodo(state, "todo-1").state;

  assert.deepEqual(selectTodos(deleted, "all"), []);
  assert.deepEqual(selectTodos(deleted, "active"), []);
  assert.deepEqual(selectTodos(deleted, "completed"), []);
});

test("selectTodos derives filtered views without mutating source state", () => {
  const first = addTodo(createTodoState(), "A", "todo-1").state;
  const second = addTodo(first, "B", "todo-2").state;
  const completed = completeTodo(second, "todo-2").state;

  const active = selectTodos(completed, "active");
  const done = selectTodos(completed, "completed");

  assert.deepEqual(active.map((todo) => todo.id), ["todo-1"]);
  assert.deepEqual(done.map((todo) => todo.id), ["todo-2"]);
  assert.equal(completed.todos.length, 2);
});

test("getTodoCounts reports active and completed totals", () => {
  const first = addTodo(createTodoState(), "A", "todo-1").state;
  const second = addTodo(first, "B", "todo-2").state;
  const completed = completeTodo(second, "todo-2").state;

  assert.deepEqual(getTodoCounts(completed), {
    all: 2,
    active: 1,
    completed: 1,
  });
});

test("normalizeTodos drops untrusted persisted records", () => {
  const normalized = normalizeTodos([
    { id: "todo-1", title: "  有效  ", status: "active" },
    { id: "", title: "无效", status: "active" },
    { id: "todo-2", title: "", status: "active" },
    { id: "todo-3", title: "未知状态", status: "deleted" },
    "not-a-todo",
  ]);

  assert.deepEqual(normalized, [
    { id: "todo-1", title: "有效", status: "active" },
  ]);
});
