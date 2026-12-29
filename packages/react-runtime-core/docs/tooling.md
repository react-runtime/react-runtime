# Tooling

- **Service keys**: `serviceKeys()`, from `@react-runtime/core/vite` ([Names and keys](./services#names-and-keys)), writes the keys
  of `Service`'s classes, so the Effect language service's key check (`deterministicKeys`) is for
  `Context.Service`'s own keys alone: give `keyPatterns` no `custom` target, which would ask the
  factories' name for a full key.
- **Lint rules**: `react-runtime-lint`, the command line of `@react-runtime/lint`, judges every
  rule on TypeScript 7, its options read from each package's `react-runtime-lint` field;
  `analyze()` does the same from code. It runs apart from ESLint, in a package's `lint` script.
- **React refresh**: count `pipe`, `withComponentProviders` and `withRootProviders` as making
  components, as `eslint-plugin-react-refresh`'s `extraHOCs` does.

To work on the packages themselves, in a clone of
[github.com/react-runtime/react-runtime](https://github.com/react-runtime/react-runtime): `pnpm install`,
then `pnpm typecheck`, `pnpm lint`, `pnpm test` and `pnpm build` (the runtime's build generates
`.generated/serviceRuntime.d.ts` first).
