// The files a layer judges by default, as ESLint's `files` globs from a package's folder: every
// source file, and the TypeScript ones (index.ts exports them too). The globs are
// @tsnlint/config's, the files its rules judge unless they name their own, so the ESLint layers and
// the rule sets judge the same files; copied here into the arrays ESLint's config types ask for.
import { SOURCES as SOURCE_GLOBS, TYPESCRIPT as TYPESCRIPT_GLOBS } from "@tsnlint/config"

/**
 * `value` frozen, typed as it is: ESLint's config types ask for mutable arrays (a `files` list),
 * though ESLint only reads a config (index.ts's frozen, for the state rule).
 */
function frozen<T extends object>(value: T): T {
  return Object.freeze(value)
}

export const SOURCES = frozen([...SOURCE_GLOBS])
export const TYPESCRIPT = frozen([...TYPESCRIPT_GLOBS])
