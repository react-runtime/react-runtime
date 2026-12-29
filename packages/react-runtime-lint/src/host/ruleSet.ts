// The framework's rules as a rule set, for a host that runs rule sets over a TypeScript 7 project
// (an editor's, a relay's): its name, the prefix its rules are named by (`react-runtime/<rule>`),
// and its judging of a project, settled as the command line (react-runtime-lint) settles a
// package's findings: the package's `react-runtime-lint` field read (the
// rules' options, the rules it turns off for some files), the `react-runtime-lint-disable`
// directives applied and the package's bulk suppressions (react-runtime-lint-suppressions.json)
// too, so a host shows what react-runtime-lint fails on and nothing more. Each finding is given by
// its rule's own name, for the host to name in full; a directive silencing nothing, and an unused
// suppression, are the command line's to report.
import type { Project } from "@typescript/native/async"
// eslint-disable-next-line no-restricted-imports -- the rules' entry, as the host's other modules read src/rules (the package has no `#/` alias its build keeps)
import { packageOptions, type Finding, type Trees } from "../rules/index.ts"
import { judging, RULE_SET } from "./judging.ts"
import { applied, suppressionsOf } from "./suppressions.ts"

/** What a host hands the rule set as it judges a project. */
export interface RuleSetOptions {
  /** The folder of the package the project is in: its options read there, paths written from it. */
  readonly cwd: string
  /** The syntax trees the host keeps for the project, across snapshots. */
  readonly trees: Trees
  /** Whether the information rules (atom-service-chain-info) judge too: an editor's. */
  readonly info?: boolean
}

/** One snapshot's judging of a project by the rule set. */
export interface RuleSetAnalysis {
  /** The findings of one file, its walk asked lazily: an editor's, for the file shown. */
  readonly findingsIn: (fileName: string) => Promise<ReadonlyArray<Finding>>
  /** The findings of every file `keep` keeps. */
  readonly findings: (keep: (fileName: string) => boolean) => Promise<ReadonlyArray<Finding>>
}

/** The rule set's own findings, by their rules' own names: the directives' reports left out. */
const own = (found: ReadonlyArray<Finding>): ReadonlyArray<Finding> =>
  found
    .filter((finding) => finding.rule.startsWith(`${RULE_SET}/`))
    .map((finding) => ({ ...finding, rule: finding.rule.slice(RULE_SET.length + 1) }))

/** The rule set's judging of `project`, settled as react-runtime-lint settles it. */
const analysis = async (
  project: Project,
  { cwd, trees, info = false }: RuleSetOptions,
): Promise<RuleSetAnalysis> => {
  const judged = await judging(project, {
    cwd,
    trees,
    options: packageOptions(cwd),
    directives: true,
    info,
  })
  const suppressions = suppressionsOf(cwd)
  return {
    findingsIn: async (fileName) => {
      const found = await judged.findingsIn(fileName)
      return own(applied(suppressions, cwd, [fileName], found).reported)
    },
    findings: async (keep) => {
      const found = await judged.findings(keep)
      const files = [...new Set(found.map((finding) => finding.fileName))]
      return own(applied(suppressions, cwd, files, found).reported)
    },
  }
}

/** The framework's rules as a rule set: the prefix of its rules' names, and its judging of a project. */
export const rules = Object.freeze({ name: RULE_SET, analysis })
