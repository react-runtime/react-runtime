// The generic rules on TypeScript 7: a rule set tsnlint runs, built with @tsnlint/config's
// ruleSet() (which matches each rule's files, reuses the host's syntax trees and gathers the
// findings), named `workspace` as the lint config's ESLint plugin is, which a tsnlint.config.ts
// names as `generic(import.meta.dirname, …)`. TypeScript 7 rules, not ESLint's (2026-12-25: the
// lint config's before), which the lint config takes its file globs and module folders from.
// `no-restricted-paths` (import-x's, ported: restrictedPaths.ts) judges the files the imports
// layer did, by the same zones (zones.ts); `immutable-data` (eslint-plugin-functional's, ported:
// immutableData.ts) the files the typescript layer did, with the same options. The rule set
// imports none of ESLint's plugins, so the editor's host loads it at no cost.
import { ruleSet, type RuleSet } from "@tsnlint/config"
import { SOURCES, TYPESCRIPT } from "./files.ts"
import { immutableData, LIBRARY_TYPES, PROCESS_FACILITIES } from "./immutableData.ts"
import { restrictedPaths } from "./restrictedPaths.ts"
import { zonesOf } from "./zones.ts"

export { SOURCES, TYPESCRIPT } from "./files.ts"
export {
  IMMUTABLE_DATA,
  LIBRARY_TYPES,
  PROCESS_FACILITIES,
  type ImmutableDataOptions,
  type TypeSpecifier,
} from "./immutableData.ts"
export { RESTRICTED_PATHS, type RestrictedPathsOptions } from "./restrictedPaths.ts"
export { foldersIn, moduleFolders, zonesOf, type Zone } from "./zones.ts"

/** What the generic rules read of a package, as its eslint.config.ts gives its layers. */
export interface GenericOptions {
  /** An app whose modules are its components: the imports layer's `componentModules`. */
  readonly componentModules?: boolean
  /** The files no-restricted-paths judges: the imports layer's `files`, every source file unset. */
  readonly files?: ReadonlyArray<string>
  /** The files immutable-data judges: the typescript layer's `files`, the TypeScript ones unset. */
  readonly typescriptFiles?: ReadonlyArray<string>
}

/** The generic rules for the package at `root`. */
export const generic = (root: string, options: GenericOptions = {}): RuleSet =>
  ruleSet({
    name: "workspace",
    root,
    rules: [
      {
        files: options.files ?? SOURCES,
        // The zones read the module folders on disk: once a snapshot, as a folder may be new.
        judge: (project) =>
          restrictedPaths(project, {
            zones: zonesOf(root, options.componentModules ?? false),
            basePath: root,
          }),
      },
      {
        files: options.typescriptFiles ?? TYPESCRIPT,
        judge: (project) =>
          immutableData(project, {
            ignoreAccessorPattern: PROCESS_FACILITIES,
            disableFor: LIBRARY_TYPES,
          }),
      },
    ],
  })
