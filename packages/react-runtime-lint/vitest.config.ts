import { defineConfig } from "vitest/config"

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    environment: "node",
    // The files a worker runs share its modules: a test leaves nothing behind.
    isolate: false,
  },
})
