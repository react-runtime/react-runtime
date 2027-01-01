// Oxlint's share of the example's ESLint layers: every rule it implements with ESLint's findings,
// converted only when what it is made of changed and kept in node_modules/.cache/oxlint.json.
import { cachedOxlint } from "@react-runtime/common-eslint-config/oxlint-run"

export default await cachedOxlint(import.meta.dirname)
