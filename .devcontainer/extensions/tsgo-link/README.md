# TSGo Link

The editor's TypeScript 7 server, made available to processes that cannot ask VS Code for it
themselves. The server is the one VS Code already runs, the workspace's build, Effect's
(`node_modules/.typescript7/tsc`, started by the TypeScript 7 extension,
`typescriptteam.native-preview`), so none of them starts one of its own.

**ESLint** is one: VS Code's ESLint server asks for API sessions on it, so typescript-eslint's typed
rules read the editor's program (`src/sessions.ts`, on `127.0.0.1:8793/session`).

The rules on TypeScript 7 (the rule sets each package's `tsnlint.config.ts` names) are shown by the
[tsnlint extension](https://github.com/tsnlint/tsnlint/tree/main/packages/vscode), which the dev
container installs too.

Its log is the **TSGo Link** output channel.
