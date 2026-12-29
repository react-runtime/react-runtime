// The rule sets on TypeScript 7 this package is judged by, which tsnlint runs in its lint and CI,
// the editor (the tsnlint extension) and Claude Code's relay: common-tsnlint's generic rules
// (no-restricted-paths, immutable-data), and the framework's own, @react-runtime/lint's, one runner
// for both since 2026-12-25 (react-runtime-lint judged the framework's in the lint script before,
// the editor alone running them here). Their information rules (atom-service-chain-info) show in
// the editor alone. The framework's from its sources (no build needed, no dependency cycle).
import { generic } from "@react-runtime/common-tsnlint/rules"
// eslint-disable-next-line import-x/no-relative-packages, no-restricted-imports -- @react-runtime/lint dev-depends on this package: depending on it by name would be a cycle
import { rules } from "../react-runtime-lint/src/index.ts"

/** Its rule sets. */
const ruleSets = Object.freeze([generic(import.meta.dirname), rules])

export default ruleSets
