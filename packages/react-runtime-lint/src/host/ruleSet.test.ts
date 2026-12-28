// @vitest-environment node
import { rmSync, writeFileSync } from "node:fs"
import path from "node:path"
import type { RuleSet } from "@tsnlint/core"
import { API, type Project } from "@typescript/native/async"
import { MutableHashMap } from "effect"
import { afterAll, describe, expect, expectTypeOf, it } from "vitest"
import { hostFiles, PANEL, RULE, servicesFile, written } from "#/test/hostFixture"
import { rules } from "./ruleSet.ts"
import { SUPPRESSIONS_FILE } from "./suppressions.ts"

// The rule set a host runs (an editor's): its findings settled as react-runtime-lint settles them,
// each by its rule's own name. Five files define `board/Panel`, so each of the four defining it is
// a finding: one suppressed in bulk, one silenced by a directive, one turned off by the package's
// field, one reported; the fifth holds a directive silencing nothing, the command line's to report.

const BOARD = "src/modules/board"

const folder = written("rule-set-", {
  ...hostFiles({ off: [{ files: [`${BOARD}/c.ts`], rules: [RULE] }] }),
  [`${BOARD}/a.ts`]: servicesFile([PANEL]),
  [`${BOARD}/b.ts`]: servicesFile([
    `// react-runtime-lint-disable-next-line ${RULE} -- on purpose`,
    PANEL,
  ]),
  [`${BOARD}/c.ts`]: servicesFile([PANEL]),
  [`${BOARD}/d.ts`]: servicesFile([PANEL]),
  [`${BOARD}/e.ts`]: servicesFile([
    `// react-runtime-lint-disable-next-line ${RULE} -- silences nothing`,
    "export const none = 0",
  ]),
})
writeFileSync(
  path.join(folder, SUPPRESSIONS_FILE),
  JSON.stringify({ [`${BOARD}/a.ts`]: { [RULE]: { count: 1 } } }),
)
const api = new API({ cwd: folder })

afterAll(async () => {
  await api.close()
  rmSync(folder, { recursive: true, force: true })
})

/** The fixture's project, as a new snapshot holds it. */
const project = async (): Promise<Project> => {
  const tsconfig = path.join(folder, "tsconfig.json")
  const snapshot = await api.createSnapshot({ openProjects: [tsconfig], ensurePrograms: true })
  const opened = snapshot.getConfiguredProject(tsconfig)
  if (opened === undefined) throw new Error(`${tsconfig} was not opened`)
  return opened
}

describe("the rule set", () => {
  it("is named as its findings are prefixed", () => {
    expect(rules.name).toBe("react-runtime")
  })

  it("fits the shape tsnlint runs, checked as the tests are type-checked", () => {
    // @tsnlint/config's RuleSet, which @tsnlint/core re-exports: a dev dependency already, so the
    // package's users install nothing for it.
    expectTypeOf(rules).toExtend<RuleSet>()
  })

  it("settles a project's findings as react-runtime-lint does, each by its rule's own name", async () => {
    const judged = await rules.analysis(await project(), {
      cwd: folder,
      trees: MutableHashMap.empty(),
    })
    const found = await judged.findings((fileName) => fileName.startsWith(`${folder}/src/`))
    expect(
      found.map((one) => [path.relative(folder, one.fileName), one.start.line + 1, one.rule]),
    ).toStrictEqual([[`${BOARD}/d.ts`, 2, "unique-service-names"]])
  }, 60_000)

  it("settles one file's findings the same, lazily (an editor's)", async () => {
    const judged = await rules.analysis(await project(), {
      cwd: folder,
      trees: MutableHashMap.empty(),
      info: true,
    })
    const perFile = await Promise.all(
      ["a", "b", "c", "d", "e"].map(async (name) =>
        judged.findingsIn(path.join(folder, `${BOARD}/${name}.ts`)),
      ),
    )
    expect(perFile.map((found) => found.map((one) => one.rule))).toStrictEqual([
      [],
      [],
      [],
      ["unique-service-names"],
      [],
    ])
  }, 60_000)
})
