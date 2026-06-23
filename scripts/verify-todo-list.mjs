import { existsSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const requiredFiles = [
  "index.html",
  "styles.css",
  "src/app.js",
  "src/todo-store.js",
  "tests/todo-store.test.mjs",
];

const checks = [
  {
    name: "src/app.js does not write localStorage directly",
    file: "src/app.js",
    pattern: /localStorage\.(setItem|removeItem|clear)/,
    shouldMatch: false,
  },
  {
    name: "index.html has no inline todo business script",
    file: "index.html",
    pattern: /<script>[\s\S]*(addTodo|toggleTodo|deleteTodo)/,
    shouldMatch: false,
  },
  {
    name: "src/todo-store.js owns local persistence adapter",
    file: "src/todo-store.js",
    pattern: /storage\.setItem\(TODO_STORAGE_KEY/,
    shouldMatch: true,
  },
];

const testResult = spawnSync("npm", ["test"], { stdio: "inherit" });
if (testResult.status !== 0) {
  process.exit(testResult.status ?? 1);
}

for (const file of requiredFiles) {
  if (!existsSync(file)) {
    console.error(`Missing required file: ${file}`);
    process.exit(1);
  }
}

for (const check of checks) {
  const content = readFileSync(check.file, "utf8");
  const matched = check.pattern.test(content);
  if (matched !== check.shouldMatch) {
    console.error(`Verification failed: ${check.name}`);
    process.exit(1);
  }
}

console.log("todo-list verification passed");
