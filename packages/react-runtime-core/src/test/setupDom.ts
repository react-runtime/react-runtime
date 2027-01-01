// What every test file starts with: Fast Refresh's hook, before React DOM loads (fastRefresh.ts;
// a file run with no DOM has none), and the DOM tests' matchers (toBeChecked, toBeInTheDocument, ...).
import "@testing-library/jest-dom/vitest"

if (typeof window !== "undefined") await import("./fastRefresh.ts")
