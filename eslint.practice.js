// From laugga/ops-templates: change it there.
import js from "@eslint/js"
import { defineConfig } from "eslint/config"
import astro from "eslint-plugin-astro"
import tseslint from "typescript-eslint"

// By name, so a repository's own scripts are linted.
const templateScripts = [
  "scripts/baselines.mjs",
  "scripts/coverage.mjs",
  "scripts/docs.mjs",
  "scripts/page-weight.mjs",
  "scripts/test-summary.mjs",
]

export default defineConfig([
  { ignores: ["dist/", ".astro/", "build/", "public/", "tests/lint/", ...templateScripts] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...astro.configs.recommended,
  {
    files: ["**/*.ts"],
    // A script inside an .astro file is linted as a .ts file no tsconfig knows.
    ignores: ["**/*.astro/*.ts"],
    extends: [tseslint.configs.recommendedTypeChecked],
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
  },
  {
    rules: {
      complexity: ["error", 10],
      "max-depth": ["error", 3],
      "max-params": ["error", 4],
      "max-lines": ["error", { max: 300, skipBlankLines: true, skipComments: true }],
      "max-lines-per-function": ["error", { max: 50, skipBlankLines: true, skipComments: true }],
    },
  },
  { files: ["tests/**"], rules: { "max-lines-per-function": "off" } },
  {
    files: ["scripts/**"],
    languageOptions: { globals: { console: "readonly", process: "readonly" } },
  },
  {
    files: ["**/*.cjs"],
    languageOptions: { sourceType: "commonjs", globals: { module: "writable", require: "readonly" } },
  },
])
