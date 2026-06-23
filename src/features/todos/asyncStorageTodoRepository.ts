import AsyncStorage from "@react-native-async-storage/async-storage";
import type { TodoRepository } from "./todoRepository";
import type { Todo } from "./todoTypes";
import { normalizeTodos } from "./todoStore";

export const TODO_STORAGE_KEY = "todo-list-react-native:v1";

type AsyncStorageLike = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
};

export function createAsyncStorageTodoRepository(
  storage: AsyncStorageLike = AsyncStorage,
): TodoRepository {
  return {
    async loadTodos() {
      try {
        const value = await storage.getItem(TODO_STORAGE_KEY);

        if (!value) {
          return { ok: true, todos: [] };
        }

        return {
          ok: true,
          todos: normalizeTodos(JSON.parse(value)),
        };
      } catch {
        return {
          ok: false,
          todos: [],
          error: "无法读取本地待办数据",
        };
      }
    },
    async saveTodos(todos: Todo[]) {
      try {
        await storage.setItem(TODO_STORAGE_KEY, JSON.stringify(todos));
        return { ok: true };
      } catch {
        return {
          ok: false,
          error: "无法保存本地待办数据",
        };
      }
    },
  };
}

export const asyncStorageTodoRepository = createAsyncStorageTodoRepository();
