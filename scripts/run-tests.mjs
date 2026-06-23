import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const roots = ["tests", "src"];
const testFilePattern = /\.(test|spec)\.(mjs|ts|tsx)$/;
const filters = process.argv.slice(2).filter((arg) => arg !== "--");

function collectTestFiles(dir) {
  if (!existsSync(dir)) {
    return [];
  }

  return readdirSync(dir)
    .flatMap((entry) => {
      const path = join(dir, entry);
      const stats = statSync(path);

      if (stats.isDirectory()) {
        return collectTestFiles(path);
      }

      return testFilePattern.test(path) ? [path] : [];
    })
    .sort();
}

const files = roots.flatMap(collectTestFiles);
const selectedFiles =
  filters.length === 0
    ? files
    : files.filter((file) => filters.some((filter) => file.includes(filter)));

if (selectedFiles.length === 0) {
  console.error(
    filters.length === 0
      ? "No test files found."
      : `No test files matched: ${filters.join(", ")}`,
  );
  process.exit(1);
}

const result = spawnSync(
  process.execPath,
  ["--import", "tsx", "--test", ...selectedFiles],
  { stdio: "inherit" },
);

process.exit(result.status ?? 1);
