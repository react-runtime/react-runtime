// The rules on TypeScript 7 this package is judged by, in its lint (tsnlint), the editor
// (the tsnlint extension) and Claude Code's relay: common-tsnlint's generic rules, by path (it
// depends on this package, so a dependency back would be a cycle).
// eslint-disable-next-line no-restricted-imports, import-x/no-relative-packages -- common-tsnlint depends on this package, so a dependency back would be a cycle
import { generic } from "../common-tsnlint/src/rules/index.ts"

/** Its rule sets. */
const ruleSets = Object.freeze([generic(import.meta.dirname)])

export default ruleSets
