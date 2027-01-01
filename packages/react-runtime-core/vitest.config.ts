import react from "@vitejs/plugin-react"
import { defaultServerConditions } from "vite"
import { defineConfig } from "vitest/config"
import { serviceKeys } from "./src/vite.ts"

export default defineConfig({
  // Each service class's key written from its name (serviceKeys, the package's own plugin).
  plugins: [serviceKeys(), react()],
  // The package's own `#/` imports resolve to src/ under the `react-runtime-source` condition
  // (package.json), as an app's Vite server can resolve it; without it, to dist/.
  resolve: { conditions: ["react-runtime-source", ...defaultServerConditions] },
  ssr: { resolve: { conditions: ["react-runtime-source", ...defaultServerConditions] } },
  test: {
    include: ["src/**/*.test.{ts,tsx}"],
    // The files a worker runs share its modules and its jsdom, which takes less than half the time
    // of one each: a test leaves nothing behind.
    isolate: false,
    environment: "jsdom",
    setupFiles: ["src/test/setupDom.ts"],
    // Two workers but in CI: with one a core, the longest tests time out on a machine short of
    // memory or busy with other work.
    ...(process.env.CI === undefined && { maxWorkers: 2 }),
  },
})
