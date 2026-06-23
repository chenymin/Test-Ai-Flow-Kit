import { createBrowserStorageAdapter, createTodoStore } from "./todo-store.js";

const store = createTodoStore({ storage: createBrowserStorageAdapter() });
let currentFilter = "all";

const elements = {
  form: document.querySelector("#todo-form"),
  titleInput: document.querySelector("#todo-title"),
  list: document.querySelector("#todo-list"),
  emptyState: document.querySelector("#empty-state"),
  message: document.querySelector("#message"),
  summary: document.querySelector("#todo-summary"),
  filters: [...document.querySelectorAll("[data-filter]")],
};

elements.form.addEventListener("submit", (event) => {
  event.preventDefault();
  const result = store.addTodo(elements.titleInput.value);

  if (!result.ok) {
    showMessage(result.error, "error");
    elements.titleInput.focus();
    render();
    return;
  }

  elements.titleInput.value = "";
  showResultMessage(result);
  render();
});

elements.filters.forEach((button) => {
  button.addEventListener("click", () => {
    currentFilter = button.dataset.filter;
    render();
  });
});

elements.list.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");
  if (!button) {
    return;
  }

  const { action, id } = button.dataset;
  const result = action === "delete"
    ? store.deleteTodo(id)
    : action === "complete"
      ? store.completeTodo(id)
      : store.restoreTodo(id);

  showResultMessage(result);
  render();
});

render();

function render() {
  const state = store.getState();
  const visibleTodos = store.getVisibleTodos(currentFilter);

  elements.summary.textContent = `${state.counts.active} 项待办，${state.counts.completed} 项完成`;
  elements.emptyState.classList.toggle("is-visible", visibleTodos.length === 0);
  elements.list.replaceChildren(...visibleTodos.map(renderTodo));

  elements.filters.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.filter === currentFilter);
  });

  if (state.storageError) {
    showMessage(state.storageError, "error");
  }
}

function renderTodo(todo) {
  const item = document.createElement("li");
  item.className = "todo-item";
  item.classList.toggle("is-completed", todo.status === "completed");

  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "todo-action";
  toggle.dataset.id = todo.id;
  toggle.dataset.action = todo.status === "completed" ? "restore" : "complete";
  toggle.textContent = todo.status === "completed" ? "恢复" : "完成";

  const title = document.createElement("span");
  title.className = "todo-title";
  title.textContent = todo.title;

  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "todo-action";
  remove.dataset.id = todo.id;
  remove.dataset.action = "delete";
  remove.textContent = "删除";

  item.append(toggle, title, remove);
  return item;
}

function showResultMessage(result) {
  if (result.storageError) {
    showMessage(result.storageError, "error");
    return;
  }
  showMessage("");
}

function showMessage(message, type = "") {
  elements.message.textContent = message;
  elements.message.classList.toggle("is-error", type === "error");
}
