# @react-runtime/lint

Lint rules for apps built on [`@react-runtime/core`](https://www.npmjs.com/package/@react-runtime/core).
They check the drawn component tree's types: a service read from above that nothing provides, a
story that does not cover its descendants, an atom chain that reaches too far, and so on. The rules
run on TypeScript 7's API.

```sh
npm install -D @react-runtime/lint @typescript/native@npm:typescript@~7.1.2 effect
```

Peer dependencies: `@typescript/native` (TypeScript 7.1, installed under that name) and `effect`
^4.1.5. The rules run apart from ESLint: add the command to a package's `lint` script.

## The command line

`react-runtime-lint` is the route for `lint` scripts and CI.

```sh
react-runtime-lint                      # the package holding the current folder
react-runtime-lint src/modules/Board    # the files under a folder
react-runtime-lint packages/app packages/ui
```

It opens each package's projects (its `tsconfig.json`, or the projects its `references` name),
judges every own file and prints the findings as ESLint's stylish output. It exits with 1 on a
finding, 2 on an unused suppression or a failed run, and 0 otherwise.

| Flag                              | What it does                                                                               |
| --------------------------------- | ------------------------------------------------------------------------------------------ |
| `--server <address>`              | Use a running TypeScript 7 server (see Backends). `REACT_RUNTIME_LINT_SERVER` sets it too. |
| `--server-required`               | Fail when that server cannot be reached, rather than using a fresh one.                    |
| `--suppress-all`                  | Write every finding to the suppressions file.                                              |
| `--suppress-rule <rule>`          | Write one rule's findings to it. Repeatable.                                               |
| `--prune-suppressions`            | Remove the suppressions nothing uses any more.                                             |
| `--pass-on-unpruned-suppressions` | Do not fail on unused suppressions.                                                        |

### Options, and rules off for some files

A package sets the rules' options in its `package.json`, under `react-runtime-lint`. The same field
turns rules off for some files: globs from the package's folder, and the rules by their full names.

```json
"react-runtime-lint": {
  "atoms": { "maxServices": 5, "maxDepth": 5 },
  "singletons": ["src/services/**"],
  "composition": { "steps": ["withPage"], "moduleFolders": ["modules", "services"] },
  "off": [{ "files": ["src/**/*.test.{ts,tsx}"], "rules": ["react-runtime/unique-service-names"] }]
}
```

`composition` holds the names `composition-order`, `service-name` and `no-plain-atoms` read, each
the framework's when unset:

| Name            | What it names                                                             | Unset                    |
| --------------- | ------------------------------------------------------------------------- | ------------------------ |
| `steps`         | Other higher-order components counted as steps by `composition-order`     | none                     |
| `providers`     | The steps declaring what a component provides                             | `withComponentProviders` |
| `rootProviders` | The steps declaring services made at the root                             | `withRootProviders`      |
| `declarations`  | The ones declaring the caller's props                                     | `withProps`              |
| `composers`     | The calls a composition is piped in                                       | `pipe`                   |
| `factories`     | The services' factories (`no-plain-atoms`, `service-name`)                | `Service`                |
| `moduleFolders` | The folders a service's module is named after, as `serviceKeys()`' option | `modules`, `services`    |

`withModuleProviders` and `withOffTreeComponent` are always steps. `service-name`'s message names
the name to write; the command line fixes nothing.

### Directives

A comment first on its line silences rules by their full names, comma-separated, with a reason
after `--`:

```ts
// react-runtime-lint-disable-next-line react-runtime/no-upstream-bound-services -- on purpose
const channel = yield * RadioChannel
```

`react-runtime-lint-disable-next-line` covers the next line that holds code. Lines holding only a
comment are passed over, so it stacks with `// @ts-expect-error`. `react-runtime-lint-disable`, in
a comment before any code, covers the whole file. A directive that silences nothing is reported, as
`react-runtime-lint/unused-directive`.

### Bulk suppressions

`react-runtime-lint-suppressions.json`, in the package's folder, uses ESLint's suppressions format
and rules. A file's findings of a rule are suppressed while there are no more than its count. Once
there are more, all of them are reported. An entry nothing uses fails the run until you prune it.

## Backends

Each run needs a TypeScript 7 server. There are three ways to get one.

1. **A fresh server** (the default). The run starts its own `tsc`, and stops it when done.
2. **An address** (`--server`, or `server` in the API). This is the socket path or Windows named
   pipe of an API session on a server that is already running. A language server hands one out for
   `custom/initializeAPISession`. The run opens its session there and closes it when done. It never
   starts or stops the server. TypeScript 7 takes one connection per address, so hand out a new one
   for each run.
3. **A connection** (`connect` in the API). A function that answers an `API` connected to your
   server. The run disposes of the snapshots it took and leaves the connection open.

If the address or `connect` fails, the run prints one warning line and falls back to a fresh
server. With `--server-required` (`serverRequired: true`) it fails instead.

### If you run the server

With an address or a connection, the server is yours. You start it, you keep it alive and you stop
it. You must also tell it about file changes. TypeScript 7.1's language server does not watch files
on Linux without an editor, and the run sends no change notices itself. Send
`workspace/didChangeWatchedFiles` for every file created, changed or deleted. The run always asks
for fresh programs (`ensurePrograms: true`), so a change the server has been told about is seen.

## The API

```ts
import { analyze } from "@react-runtime/lint"

const { findings, packages } = await analyze({
  files: ["src"], // files and folders; the current package unset
  cwd: process.cwd(), // where `files` are read from
  options: { atoms: { maxServices: 5 } }, // replaces each package's `react-runtime-lint` field
  directives: true, // apply react-runtime-lint-disable comments
  server: process.env.REACT_RUNTIME_LINT_SERVER, // or connect: async () => myApi
  serverRequired: false,
  warn: (line) => console.warn(line), // where the fallback warning goes
})
```

`findings` have the rule's full name, the file and the place (lines and characters from 0).
`packages` lists every package judged with all its judged files. Suppressions are the command
line's.

The root entry also exports `rules`, a rule set for a host that runs rule sets over a TypeScript 7
project, such as an editor's. Its findings are settled as the command line settles them: the
package's `react-runtime-lint` field, its directives and its bulk suppressions apply, so the host
shows what the command line fails on. `analysis` judges one project with the findings as the rules
give them, and `trees` keeps the syntax trees across snapshots.

## Rules

Every rule runs on the command line and in the API, named `react-runtime/<rule>`:
`composition-order`, `service-name`, `no-plain-atoms`, `provided-above`,
`no-upstream-bound-services`, `no-upstream-optional-services`, `standalone-covers-descendants`,
`atom-service-depth`, `atom-chain-depth`, `no-root-services-in-pipes`, `unique-service-names`,
`view-reads-own-services`, `no-unread-declarations`, `reads-in-requirements` and
`no-build-time-calls`. `atom-service-chain-info` reports information, and only under `info: true`.

### From ESLint

The package has no ESLint entry any more. Remove `@react-runtime/lint/eslint` from the ESLint config, move
`composition({ ... })`'s names to the `composition` field above (its `files` to `off`), turn
`eslint-disable` comments naming `react-runtime/` rules into `react-runtime-lint-disable`
directives, and run `react-runtime-lint` in the `lint` script.

Each rule is documented in
[the Lint rules guide](https://react-runtime.github.io/react-runtime/rules#composition-order),
under its own name.

## Licence

MIT, see [LICENSE.md](LICENSE.md).
