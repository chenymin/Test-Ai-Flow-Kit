import { SafeAreaView, StatusBar, StyleSheet } from "react-native";

import { TodoScreen } from "./src/features/todos/TodoScreen";

export default function App() {
  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <TodoScreen />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#f6f7f9",
  },
});
