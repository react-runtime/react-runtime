// @react-runtime/lint: the rules for @react-runtime/core's compositions on TypeScript 7's API.
// `analyze()` judges the packages holding the given files on a backend of the caller's choice (a
// fresh TypeScript 7 server unset), as the command line, react-runtime-lint, does. `rules` is the
// rule set for a host that runs rule sets over a TypeScript 7 project (an editor's), its findings
// settled as the command line settles them; `analysis` judges one project, its findings as the
// rules give them, and `trees` keeps the syntax trees. Its peers: @typescript/native (TypeScript 7's
// JavaScript API) and effect.
export {
  analyze,
  projectsOf,
  type AnalyzeOptions,
  type Analyzed,
  type JudgedPackage,
} from "./host/analyze.ts"
export { SERVER_VARIABLE, type BackendOptions, type Connect } from "./host/backend.ts"
export { DIRECTIVE, FILE_DIRECTIVE, UNUSED_DIRECTIVE } from "./host/directives.ts"
export { rules, type RuleSetAnalysis, type RuleSetOptions } from "./host/ruleSet.ts"
export { SUPPRESSIONS_FILE } from "./host/suppressions.ts"
export {
  analysis,
  FIELD,
  packageOptions,
  trees,
  type Analysis,
  type AnalysisOptions,
  type AtomOptions,
  type CompositionOptions,
  type Finding,
  type OffOptions,
  type PackageOptions,
  type Trees,
} from "./rules/index.ts"
