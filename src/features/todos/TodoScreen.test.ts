import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("TodoScreen renders mobile todo controls through the controller hook", () => {
  const source = readFileSync("src/features/todos/TodoScreen.tsx", "utf8");

  assert.match(source, /useTodosController/);
  assert.match(source, /FlatList/);
  assert.match(source, /TextInput/);
  assert.match(source, /Pressable/);
  assert.match(source, /keyExtractor=\{\(item\)\s*=>\s*item\.id\}/);
  assert.match(source, /onSubmitEditing/);
  assert.match(source, /全部/);
  assert.match(source, /待办/);
  assert.match(source, /完成/);
});

test("TodoScreen keeps persistence and browser APIs out of the UI layer", () => {
  const source = readFileSync("src/features/todos/TodoScreen.tsx", "utf8");

  assert.doesNotMatch(source, /AsyncStorage/);
  assert.doesNotMatch(source, /document\.|window\.|localStorage/);
});

test("useTodosController connects domain state to repository with memoized selectors", () => {
  const source = readFileSync("src/features/todos/useTodosController.ts", "utf8");

  assert.match(source, /asyncStorageTodoRepository/);
  assert.match(source, /addTodo/);
  assert.match(source, /completeTodo/);
  assert.match(source, /restoreTodo/);
  assert.match(source, /deleteTodo/);
  assert.match(source, /selectTodos/);
  assert.match(source, /useMemo/);
  assert.doesNotMatch(source, /@react-native-async-storage\/async-storage/);
  assert.doesNotMatch(source, /createContext/);
});
