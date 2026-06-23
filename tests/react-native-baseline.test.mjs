import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

test("Expo React Native baseline files are present", () => {
  for (const file of ["App.tsx", "app.json", "babel.config.js", "tsconfig.json"]) {
    assert.equal(existsSync(file), true, `${file} should exist`);
  }
});

test("package scripts expose Expo and TypeScript commands", () => {
  const pkg = JSON.parse(readFileSync("package.json", "utf8"));

  assert.equal(pkg.main, "node_modules/expo/AppEntry.js");
  assert.equal(pkg.devDependencies["babel-preset-expo"], "54.0.11");
  assert.equal(pkg.scripts.start, "expo start");
  assert.equal(pkg.scripts.ios, "expo start --ios");
  assert.equal(pkg.scripts.android, "expo start --android");
  assert.equal(pkg.scripts.typecheck, "tsc --noEmit");
});

test("Babel config uses the Expo Babel preset", () => {
  const babelConfig = readFileSync("babel.config.js", "utf8");

  assert.match(babelConfig, /presets:\s*\[\s*["']babel-preset-expo["']\s*\]/);
});

test("App.tsx mounts the React Native TodoScreen", () => {
  const app = readFileSync("App.tsx", "utf8");

  assert.match(app, /import\s+\{\s*TodoScreen\s*\}\s+from\s+["']\.\/src\/features\/todos\/TodoScreen["']/);
  assert.match(app, /<TodoScreen\s*\/>/);
});

test("TodoScreen is a React Native component and does not use DOM APIs", () => {
  const screen = readFileSync("src/features/todos/TodoScreen.tsx", "utf8");

  assert.match(screen, /from\s+["']react-native["']/);
  assert.match(screen, /React Native 待办清单/);
  assert.doesNotMatch(screen, /document\.|window\.|localStorage/);
});
