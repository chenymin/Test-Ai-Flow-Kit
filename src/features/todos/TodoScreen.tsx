import { useMemo, useState } from "react";
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import type { Todo, TodoFilter } from "./todoTypes";
import { useTodosController } from "./useTodosController";

const filters: Array<{ label: string; value: TodoFilter }> = [
  { label: "全部", value: "all" },
  { label: "待办", value: "active" },
  { label: "完成", value: "completed" },
];

export function TodoScreen() {
  const [draft, setDraft] = useState("");
  const {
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
  } = useTodosController();

  const summary = useMemo(
    () => `${counts.active} 个待办 · ${counts.completed} 个完成`,
    [counts.active, counts.completed],
  );

  const submitTodo = () => {
    if (createTodo(draft)) {
      setDraft("");
    }
  };

  const renderTodo = ({ item }: { item: Todo }) => {
    const isCompleted = item.status === "completed";

    return (
      <View style={styles.todoItem}>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: isCompleted }}
          onPress={() =>
            isCompleted ? markActive(item.id) : markCompleted(item.id)
          }
          style={[styles.statusButton, isCompleted && styles.statusDone]}
        >
          <Text style={styles.statusButtonText}>
            {isCompleted ? "恢复" : "完成"}
          </Text>
        </Pressable>
        <Text style={[styles.todoTitle, isCompleted && styles.todoDone]}>
          {item.title}
        </Text>
        <Pressable onPress={() => removeTodo(item.id)} style={styles.delete}>
          <Text style={styles.deleteText}>删除</Text>
        </Pressable>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.eyebrow}>React Native 待办清单</Text>
      <Text style={styles.title}>React Native 待办清单</Text>
      <Text style={styles.summary}>{isLoaded ? summary : "正在读取本地数据"}</Text>

      <View style={styles.form}>
        <TextInput
          accessibilityLabel="新增待办"
          onChangeText={setDraft}
          onSubmitEditing={submitTodo}
          placeholder="输入新的待办"
          returnKeyType="done"
          style={styles.input}
          value={draft}
        />
        <Pressable onPress={submitTodo} style={styles.addButton}>
          <Text style={styles.addButtonText}>新增</Text>
        </Pressable>
      </View>

      {inputError ? <Text style={styles.errorText}>{inputError}</Text> : null}
      {storageError ? <Text style={styles.errorText}>{storageError}</Text> : null}

      <View style={styles.filters}>
        {filters.map((option) => {
          const selected = filter === option.value;
          return (
            <Pressable
              key={option.value}
              onPress={() => setFilter(option.value)}
              style={[styles.filterButton, selected && styles.filterSelected]}
            >
              <Text
                style={[
                  styles.filterText,
                  selected && styles.filterTextSelected,
                ]}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <FlatList
        ListEmptyComponent={
          <Text style={styles.emptyText}>暂无待办，先新增一个。</Text>
        }
        contentContainerStyle={styles.listContent}
        data={visibleTodos}
        keyExtractor={(item) => item.id}
        renderItem={renderTodo}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    backgroundColor: "#f6f7f9",
  },
  eyebrow: {
    color: "#2f6fed",
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 8,
  },
  title: {
    color: "#18202a",
    fontSize: 28,
    fontWeight: "700",
    marginBottom: 8,
  },
  summary: {
    color: "#667085",
    fontSize: 16,
    marginBottom: 20,
  },
  form: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
    marginBottom: 10,
  },
  input: {
    backgroundColor: "#ffffff",
    borderColor: "#d0d5dd",
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    fontSize: 16,
    minHeight: 46,
    paddingHorizontal: 14,
  },
  addButton: {
    alignItems: "center",
    backgroundColor: "#2f6fed",
    borderRadius: 8,
    minHeight: 46,
    minWidth: 72,
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  addButtonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "700",
  },
  errorText: {
    color: "#b42318",
    fontSize: 14,
    marginBottom: 8,
  },
  filters: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 14,
  },
  filterButton: {
    backgroundColor: "#ffffff",
    borderColor: "#d0d5dd",
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  filterSelected: {
    backgroundColor: "#18202a",
    borderColor: "#18202a",
  },
  filterText: {
    color: "#344054",
    fontSize: 14,
    fontWeight: "600",
  },
  filterTextSelected: {
    color: "#ffffff",
  },
  listContent: {
    gap: 10,
    paddingBottom: 24,
  },
  todoItem: {
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderColor: "#eaecf0",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 10,
    minHeight: 60,
    padding: 12,
  },
  statusButton: {
    alignItems: "center",
    borderColor: "#2f6fed",
    borderRadius: 8,
    borderWidth: 1,
    minWidth: 58,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  statusDone: {
    borderColor: "#667085",
  },
  statusButtonText: {
    color: "#2f6fed",
    fontSize: 13,
    fontWeight: "700",
  },
  todoTitle: {
    color: "#18202a",
    flex: 1,
    fontSize: 16,
  },
  todoDone: {
    color: "#98a2b3",
    textDecorationLine: "line-through",
  },
  delete: {
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  deleteText: {
    color: "#b42318",
    fontSize: 14,
    fontWeight: "700",
  },
  emptyText: {
    color: "#667085",
    fontSize: 15,
    paddingTop: 24,
    textAlign: "center",
  },
});
