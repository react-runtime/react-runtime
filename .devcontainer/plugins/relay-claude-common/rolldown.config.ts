// The relay bundled into dist/, untracked: relay.mjs, main.ts and what it imports (Effect among it)
// as one ES module for Node, which holds about 68 MB running against about 115 MB run from its
// TypeScript sources. The host of the rules on TypeScript 7 is not bundled: it is the project's
// own @tsnlint/core, which the relay imports from the project only when it runs
// TypeScript 7 of its own (host.ts), as it reads the rule sets a package's tsnlint.config.ts names
// from the project. Nothing else is left to resolve: the image holds dist/ alone.
import { defineConfig } from "rolldown"

export default defineConfig({
  input: "main.ts",
  platform: "node",
  resolve: {
    conditionNames: ["workspace-source", "import", "node", "default"],
  },
  transform: { target: "node24" },
  output: {
    dir: "dist",
    entryFileNames: "relay.mjs",
    chunkFileNames: "[name].mjs",
    format: "esm",
    comments: { legal: true, annotation: false, jsdoc: false },
  },
})
