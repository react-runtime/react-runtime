// The host of the rules on TypeScript 7 the relay judges by where no VS Code window answers for
// them: the project's own @tsnlint/core, versioned with the project rather than the dev container,
// loaded from the copy the relay's folder installs, as the tsnlint extension runs it in the editor,
// and used only at the MAJOR version the relay reads.
import fs from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"
import { pathToFileURL } from "node:url"
import type { connect } from "@tsnlint/core"

/** The host's package, as a project installs it. */
const HOST = "@tsnlint/core"

/** The major version of @tsnlint/core whose interface the relay reads. */
const MAJOR = "1"

/** The version of the @tsnlint/core `folder` resolves, none when its package.json names none. */
const versionIn = (folder: string): string | undefined => {
  const file = createRequire(path.join(folder, "package.json")).resolve(`${HOST}/package.json`)
  const read: unknown = JSON.parse(fs.readFileSync(file, "utf8"))
  const version: unknown =
    typeof read === "object" && read !== null ? Reflect.get(read, "version") : undefined
  return typeof version === "string" ? version : undefined
}

/** Whether a loaded module's `connect` is one: a function, at the version that names it so. */
const isConnect = (value: unknown): value is typeof connect => typeof value === "function"

/** The host's `connect` as `folder` has it installed; an error saying why when it cannot be used. */
export const hostConnect = async (folder: string): Promise<typeof connect> => {
  const file = createRequire(path.join(folder, "package.json")).resolve(HOST)
  const version = versionIn(folder)
  const older = `${file} is ${HOST} ${String(version)}, the relay reads ${MAJOR}.x: update the one that is older`
  if (version?.split(".", 1)[0] !== MAJOR) throw new Error(older)
  const module: unknown = await import(pathToFileURL(file).href)
  const found: unknown =
    typeof module === "object" && module !== null ? Reflect.get(module, "connect") : undefined
  if (!isConnect(found)) throw new Error(older)
  return found
}
