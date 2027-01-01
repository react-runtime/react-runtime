import * as lint from "@react-runtime/common-eslint-config"
import { defineConfig, globalIgnores } from "eslint/config"

// The tests, which Vitest runs in Node (the DOM's in jsdom), and their setup.
const TESTS = ["src/**/*.test.{ts,tsx}", "src/test/**"]

// What Node runs: the tests, the configs (the docs site's, docs/.vitepress/, among them) and the
// generate step.
const NODE = [...TESTS, "*.config.ts", "scripts/**", "docs/.vitepress/*.mts"]

export const layers = defineConfig([
  // What the tools write: the build, the coverage, and VitePress's site (the root's docs:build)
  // and its cache. The docs site's pages and config are linted as the rest.
  globalIgnores(["dist", "coverage", "docs/.vitepress/dist", "docs/.vitepress/cache"]),
  lint.strict,
  lint.javascript(),
  lint.typescript(import.meta.dirname),
  {
    // The package's API, published as its build: every exported function says its types.
    files: ["src/**/*.{ts,tsx}"],
    ignores: TESTS,
    rules: { "@typescript-eslint/explicit-module-boundary-types": "error" },
  },
  {
    // An empty interface extending one type: a name of its own for that type, which TypeScript
    // keeps apart from the type it names (testing.ts' ProvidersLayer).
    files: lint.TYPESCRIPT,
    rules: {
      "@typescript-eslint/no-empty-object-type": [
        "error",
        { allowInterfaces: "with-single-extends" },
      ],
    },
  },
  lint.react({
    hocs: [
      "withComponentProviders",
      "withRootProviders",
      "withModuleProviders",
      "withOffTreeComponent",
    ],
  }),
  lint.imports(import.meta.dirname),
  lint.browser(["src/**"]).map((config) => ({ ...config, ignores: TESTS })),
  lint.node(NODE),
  { files: NODE, settings: { n: { version: ">=26.13" } } },
  lint.tests(),
  lint.json(),
  lint.markdown(),
  {
    // * Each lint rule's anchor (`<a id>`), the fragment its documentation links to: Markdown has
    // * no anchor of its own.
    files: ["README.md"],
    rules: { "markdown/no-html": ["error", { allowed: ["a"] }] },
  },
  lint.yaml(),
  lint.prettier,
])

// Oxlint runs the rules it implements (oxlint.config.ts, from these layers); ESLint the rest. The
// composition's own rules are @react-runtime/lint's, which tsnlint runs in the lint script from the
// workspace's sources (tsnlint.config.ts: no build needed, no dependency cycle).
export default await lint.withoutOxlintRules(layers)
