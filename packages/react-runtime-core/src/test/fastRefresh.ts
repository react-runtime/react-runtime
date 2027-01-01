// Fast Refresh in the tests, its runtime attached to React as a dev server attaches it. React DOM
// looks for the hook once, as it loads, and the files a worker runs share one React DOM: so
// setupDom.ts attaches it, before the first of them loads React DOM, and a file that edits modules
// (compose/refresh.test.tsx, compose/lazyChains.test.tsx) takes the runtime from here.

/** The refresh runtime's calls a dev server makes (@vitejs/plugin-react's refresh-runtime.js). */
interface RefreshRuntime {
  readonly injectIntoGlobalHook: (globalObject: typeof globalThis) => void
  readonly register: (type: unknown, id: string) => void
  readonly registerExportsForReactRefresh: (filename: string, moduleExports: object) => void
  readonly validateRefreshBoundaryAndEnqueueUpdate: (
    id: string,
    prevExports: object,
    nextExports: object,
  ) => string | undefined
}

// Its path by a name, as TypeScript resolves an import's literal path, and none is there for the
// plugin's virtual one.
const RUNTIME = "/@react-refresh"
// oxlint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- the plugin's own runtime, typed by the calls above
export const Refresh = (await import(/* @vite-ignore */ RUNTIME)) as RefreshRuntime
Refresh.injectIntoGlobalHook(globalThis)
