import { useCallback, useEffect, useMemo, useState } from "react";
import { asyncStorageTodoRepository } from "./asyncStorageTodoRepository";
import type { TodoRepository } from "./todoRepository";
import type { TodoFilter, TodoState } from "./todoTypes";
import {
  addTodo,
  completeTodo,
  createTodoState,
  deleteTodo,
  getTodoCounts,
  restoreTodo,
  selectTodos,
} from "./todoStore";

type UseTodosControllerOptions = {
  repository?: TodoRepository;
};

export function useTodosController({
  repository = asyncStorageTodoRepository,
}: UseTodosControllerOptions = {}) {
  const [state, setState] = useState<TodoState>(() => createTodoState());
  const [filter, setFilter] = useState<TodoFilter>("all");
  const [inputError, setInputError] = useState<string>();
  const [storageError, setStorageError] = useState<string>();
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    let isMounted = true;

    repository.loadTodos().then((result) => {
      if (!isMounted) {
        return;
      }

      setState(createTodoState(result.todos));
      setStorageError(result.error);
      setIsLoaded(true);
    });

    return () => {
      isMounted = false;
    };
  }, [repository]);

  const persistState = useCallback(
    async (nextState: TodoState) => {
      const result = await repository.saveTodos(nextState.todos);
      setStorageError(result.error);
    },
    [repository],
  );

  const commitState = useCallback(
    (nextState: TodoState) => {
      setState(nextState);
      void persistState(nextState);
    },
    [persistState],
  );

  const createTodo = useCallback(
    (title: string) => {
      const result = addTodo(state, title);
      setInputError(result.error);

      if (result.ok) {
        commitState(result.state);
      }

      return result.ok;
    },
    [commitState, state],
  );

  const markCompleted = useCallback(
    (id: string) => {
      commitState(completeTodo(state, id).state);
    },
    [commitState, state],
  );

  const markActive = useCallback(
    (id: string) => {
      commitState(restoreTodo(state, id).state);
    },
    [commitState, state],
  );

  const removeTodo = useCallback(
    (id: string) => {
      commitState(deleteTodo(state, id).state);
    },
    [commitState, state],
  );

  const visibleTodos = useMemo(
    () => selectTodos(state, filter),
    [filter, state],
  );
  const counts = useMemo(() => getTodoCounts(state), [state]);

  return {
    counts,
    createTodo,
    filter,
    inputError,
    isLoaded,
    markActive,
    markCompleted,
    removeTodo,
    setFilter,
    storageError,
    visibleTodos,
  };
}
