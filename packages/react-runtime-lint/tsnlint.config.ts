// The rule sets tsnlint runs on this package (its lint), on TypeScript 7: common-tsnlint's generic
// rules (no-restricted-paths, immutable-data).
import { generic } from "@react-runtime/common-tsnlint/rules"

/** Its rule sets. */
const ruleSets = Object.freeze([generic(import.meta.dirname)])

export default ruleSets
