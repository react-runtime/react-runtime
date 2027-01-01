// The example app's ESLint layers: its TypeScript and React, which a bundler serves to browsers,
// its Vite config and this file, which Node runs, its page, its JSON and its README.
import { defineConfig } from "eslint/config"
import * as lint from "@react-runtime/common-eslint-config"

export const layers = defineConfig([
  // * Vite's build, built, not written.
  { ignores: ["dist/"] },
  lint.strict,
  lint.javascript(),
  lint.typescript(import.meta.dirname),
  lint.react({ refresh: true }),
  lint.imports(import.meta.dirname),
  lint.browser(["src/**/*.{ts,tsx}"]),
  lint.node(["*.config.ts"]),
  lint.json(),
  lint.html(),
  lint.markdown(),
  lint.prettier,
])

// Oxlint runs the rules it implements (oxlint.config.ts, from these layers); ESLint the rest.
export default await lint.withoutOxlintRules(layers)
