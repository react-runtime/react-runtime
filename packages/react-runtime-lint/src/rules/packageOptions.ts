// The analysis's options a package gives: its package.json's `react-runtime-lint` field, which
// every host finds from the folder messages are written from (the command line's, the editor
// session's). The atom rules' limits:
//
//   "react-runtime-lint": { "atoms": { "maxServices": 5, "maxDepth": 5 } }
//
// and the names composition-order, service-name and no-plain-atoms read, what ESLint's
// `composition({ ... })` took (its `files` is the field's `off`):
//
//   "react-runtime-lint": { "composition": { "steps": ["withPage"], "moduleFolders": ["features"] } }
//
// No field, or none of a name: its default (maxServices 1, atom-chain-depth off, getters `get`,
// effect-atom's reading hooks, singletons `src/services/**`, the framework's names for the
// composition). The field's `off`, rules off for some files, is read here too and applied by the
// host (src/host/off.ts):
//
//   "react-runtime-lint": { "off": [{ "files": ["src/**/*.test.tsx"], "rules": ["react-runtime/unique-service-names"] }] }
import fs from "node:fs"
import path from "node:path"

/** The atom rules' limits and the names atoms are read through. */
export interface AtomOptions {
  /** How many services the chain behind an atom read from another component's service may reach. */
  readonly maxServices?: number
  /** How many atoms a chain inside one service may hold: atom-chain-depth on only when given. */
  readonly maxDepth?: number
  /** The names an atom's definition reads other atoms through. */
  readonly getters?: ReadonlyArray<string>
  /** The hooks a view reads atoms through. */
  readonly hooks?: ReadonlyArray<string>
}

/**
 * The names composition-order, service-name and no-plain-atoms read, each a project's own; the
 * framework's unset.
 */
export interface CompositionOptions {
  /** Other higher-order components counted as steps by composition-order, beside the providers. */
  readonly steps?: ReadonlyArray<string>
  /** The steps declaring what a component provides (withComponentProviders). */
  readonly providers?: ReadonlyArray<string>
  /** The steps declaring services made at the root (withRootProviders). */
  readonly rootProviders?: ReadonlyArray<string>
  /** The ones declaring the caller's props (withProps). */
  readonly declarations?: ReadonlyArray<string>
  /** The composers a composition is piped in (the analysis's `composers`, else pipe). */
  readonly composers?: ReadonlyArray<string>
  /**
   * The services' factories (Service): whose makes make no plain atom and keep none past their
   * instance (no-plain-atoms), and whose classes service-name reads.
   */
  readonly factories?: ReadonlyArray<string>
  /**
   * The folders a service's module is named after (`modules`, then `services`): service-name's,
   * as serviceKeys()' option of that name in the Vite config.
   */
  readonly moduleFolders?: ReadonlyArray<string>
}

/** Rules off for some files: globs from the package's folder, and the rules by their full names. */
export interface OffOptions {
  readonly files: ReadonlyArray<string>
  readonly rules: ReadonlyArray<string>
}

/** What a package's `react-runtime-lint` field gives. */
export interface PackageOptions {
  readonly atoms?: AtomOptions
  /** Globs (from the package's folder) of the root services' files, domain state. */
  readonly singletons?: ReadonlyArray<string>
  /** The names composition-order, service-name and no-plain-atoms read. */
  readonly composition?: CompositionOptions
  /** Rules off for some of the package's files; none unset. */
  readonly off?: ReadonlyArray<OffOptions>
}

/** The field's name. */
export const FIELD = "react-runtime-lint"

/** `value`'s fields, none when it is no object. */
const fieldsOf = (value: unknown): Readonly<Record<string, unknown>> =>
  typeof value === "object" && value !== null ? Object.fromEntries(Object.entries(value)) : {}

/** A positive whole number, else none. */
const countOf = (value: unknown): number | undefined =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 1 ? value : undefined

/** A list of names, else none. */
const namesOf = (value: unknown): ReadonlyArray<string> | undefined =>
  Array.isArray(value) && value.every((one) => typeof one === "string") ? value : undefined

/** The options the package at `folder` gives; none where its package.json has no field. */
export const packageOptions = (folder: string): PackageOptions => {
  const read = ((): unknown => {
    try {
      return JSON.parse(fs.readFileSync(path.join(folder, "package.json"), "utf8"))
    } catch {
      return undefined
    }
  })()
  const own = fieldsOf(fieldsOf(read)[FIELD])
  const atoms = fieldsOf(own.atoms)
  const maxServices = countOf(atoms.maxServices)
  const maxDepth = countOf(atoms.maxDepth)
  const getters = namesOf(atoms.getters)
  const hooks = namesOf(atoms.hooks)
  const singletons = namesOf(own.singletons)
  const named = fieldsOf(own.composition)
  const composition = Object.fromEntries(
    (
      [
        "steps",
        "providers",
        "rootProviders",
        "declarations",
        "composers",
        "factories",
        "moduleFolders",
      ] as const
    ).flatMap((key) => {
      const names = namesOf(named[key])
      return names === undefined ? [] : [[key, names] as const]
    }),
  ) satisfies CompositionOptions
  const off = (Array.isArray(own.off) ? own.off : []).map(fieldsOf).flatMap((one) => {
    const files = namesOf(one.files)
    const rules = namesOf(one.rules)
    return files === undefined || rules === undefined ? [] : [{ files, rules }]
  })
  return {
    atoms: {
      ...(maxServices !== undefined && { maxServices }),
      ...(maxDepth !== undefined && { maxDepth }),
      ...(getters !== undefined && { getters }),
      ...(hooks !== undefined && { hooks }),
    },
    ...(singletons !== undefined && { singletons }),
    ...(Object.keys(composition).length > 0 && { composition }),
    ...(off.length > 0 && { off }),
  }
}
