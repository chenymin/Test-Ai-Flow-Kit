import { existsSync, readFileSync } from "node:fs";

const requiredFiles = [
  "App.tsx",
  "app.json",
  "babel.config.js",
  "tsconfig.json",
  "src/features/todos/TodoScreen.tsx",
  "src/features/todos/useTodosController.ts",
  "src/features/todos/todoStore.ts",
  "src/features/todos/todoTypes.ts",
  "src/features/todos/todoRepository.ts",
  "src/features/todos/asyncStorageTodoRepository.ts",
];

const sourceFiles = requiredFiles.filter((file) => /\.(ts|tsx)$/.test(file));

function fail(message) {
  console.error(`verify:todo-list-react-native failed: ${message}`);
  process.exitCode = 1;
}

for (const file of requiredFiles) {
  if (!existsSync(file)) {
    fail(`${file} is missing`);
  }
}

for (const file of sourceFiles.filter((path) => existsSync(path))) {
  const source = readFileSync(file, "utf8");

  if (/document\.|window\.|localStorage/.test(source)) {
    fail(`${file} uses Web DOM or browser storage APIs`);
  }

  if (/keyExtractor=\{.*index|key=\{.*index/s.test(source)) {
    fail(`${file} appears to use an index as a list key`);
  }

  if (/createContext/.test(source)) {
    fail(`${file} creates context for todo state`);
  }
}

const repositorySource = existsSync(
  "src/features/todos/asyncStorageTodoRepository.ts",
)
  ? readFileSync("src/features/todos/asyncStorageTodoRepository.ts", "utf8")
  : "";

if (!/TODO_STORAGE_KEY\s*=\s*"todo-list-react-native:v1"/.test(repositorySource)) {
  fail("repository does not use the versioned storage key");
}

for (const file of sourceFiles.filter((path) => existsSync(path))) {
  const source = readFileSync(file, "utf8");
  const isRepository = file.endsWith("asyncStorageTodoRepository.ts");

  if (!isRepository && /AsyncStorage|@react-native-async-storage\/async-storage/.test(source)) {
    fail(`${file} references AsyncStorage outside the repository`);
  }
}

const appSource = existsSync("App.tsx") ? readFileSync("App.tsx", "utf8") : "";

if (!/<TodoScreen\s*\/>/.test(appSource)) {
  fail("App.tsx does not mount TodoScreen");
}

const screenSource = existsSync("src/features/todos/TodoScreen.tsx")
  ? readFileSync("src/features/todos/TodoScreen.tsx", "utf8")
  : "";

for (const expected of ["FlatList", "TextInput", "Pressable", "useTodosController"]) {
  if (!screenSource.includes(expected)) {
    fail(`TodoScreen.tsx is missing ${expected}`);
  }
}

if (!process.exitCode) {
  console.log("verify:todo-list-react-native passed");
}
