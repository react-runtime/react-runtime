// service-name on TypeScript 7: a service's first argument its module and class. The Effect
// language service's key patterns all begin with the package's name, so its check cannot ask for
// the bare name serviceKeys() (modules/keys) turns into a key. This rule does:
//
//   a class extending `Service<X>()(name, ...)` is named, and its `name` is a string literal of its
//   module and class, `"Board/BoardService"` (keys' serviceName: the folder the file is in, or the
//   one above a `services` folder, and the class's name; the file's name plays no part; turned
//   into the full path at run time). The factories are matched by the name called (`factories`,
//   Service unset), as the package's other rules match them; called on a namespace (`M.Service`),
//   only one imported from the package, as Effect's `Context.Service` shares the name.
//
// Its messages say the name to write. The host applies no fixes (ESLint's rule wrote the name in
// place of another, or before the make where there was none): the finding stands until it is
// written. It reads the file's syntax and the package.json files above it alone.
import fs from "node:fs"
import {
  isCallExpression,
  isClassDeclaration,
  isClassExpression,
  isExpressionWithTypeArguments,
  isIdentifier,
  isImportDeclaration,
  isNamespaceImport,
  isPropertyAccessExpression,
  isStringLiteral,
  SyntaxKind,
  type CallExpression,
  type ClassDeclaration,
  type ClassExpression,
  type SourceFile,
} from "@typescript/native/ast"
import { MutableHashMap } from "effect"
import { slashed } from "./atoms.ts"
import { findingAt, type Finding } from "./finding.ts"
// The name derivation of @react-runtime/core/vite's serviceKeys() (a copy, key.ts).
import { serviceName as nameOf } from "./key.ts"
import { memo, type DrawnTree } from "./tree.ts"

/** What service-name reads. */
export interface ServiceNameNames {
  /** The services' factories (Service). */
  readonly factories: ReadonlySet<string>
  /** As serviceKeys()' option of that name (`modules`, then `services`, unset). */
  readonly moduleFolders?: ReadonlyArray<string> | undefined
}

/** A rule's name, as findings carry it. */
const RULE = "service-name"

/** The package the factories are imported from, a namespace of it among them. */
const PACKAGE = "@react-runtime/core"

/** A package: its name and folder. */
interface Owner {
  readonly name: string
  readonly folder: string
}

/** The name a package.json at `folder` gives, none when it gives none. */
const manifestName = (folder: string): string | undefined => {
  try {
    const read: unknown = JSON.parse(fs.readFileSync(`${folder}/package.json`, "utf8"))
    const name: unknown =
      typeof read === "object" && read !== null && "name" in read ? read.name : undefined
    return typeof name === "string" ? name : undefined
  } catch {
    return undefined
  }
}

/** The local names `file` imports the package's namespace under. */
const namespacesOf = (file: SourceFile): ReadonlySet<string> =>
  new Set(
    file.statements.flatMap((statement) => {
      if (!isImportDeclaration(statement) || !isStringLiteral(statement.moduleSpecifier)) return []
      const bindings = statement.importClause?.namedBindings
      return bindings !== undefined &&
        statement.moduleSpecifier.text === PACKAGE &&
        isNamespaceImport(bindings)
        ? [bindings.name.text]
        : []
    }),
  )

/** service-name's judge: the findings of the service classes a file defines. */
export const serviceName = (
  tree: DrawnTree,
  { factories, moduleFolders }: ServiceNameNames,
): ((file: SourceFile) => Promise<ReadonlyArray<Finding>>) => {
  const owners = MutableHashMap.empty<string, Owner>()
  /** The package holding a file in `folder`: the nearest package.json above it naming one. */
  const packageOf = (folder: string): Owner =>
    memo(owners, folder, () => {
      const name = manifestName(folder)
      if (name !== undefined) return { name, folder }
      const above = folder.slice(0, Math.max(folder.lastIndexOf("/"), 0))
      return above === "" ? { name: "", folder: "" } : packageOf(above)
    })

  // oxlint-disable-next-line @typescript-eslint/require-await -- every judge answers a promise
  return async (file) => {
    if ([...factories].every((name) => !file.text.includes(name))) return []
    const namespaces = namespacesOf(file)
    /** The factory's call a class extends: `F<X>()(name, ...)`, the outer call. */
    const factoryCall = (node: ClassDeclaration | ClassExpression): CallExpression | undefined => {
      const clause = node.heritageClauses?.find(
        (heritage) => heritage.token === SyntaxKind.ExtendsKeyword,
      )
      const [element] = clause?.types ?? []
      const outer =
        element !== undefined && isExpressionWithTypeArguments(element)
          ? element.expression
          : undefined
      if (outer === undefined || !isCallExpression(outer) || !isCallExpression(outer.expression))
        return undefined
      const callee = outer.expression.expression
      const isFactory = isIdentifier(callee)
        ? factories.has(callee.text)
        : isPropertyAccessExpression(callee) &&
          isIdentifier(callee.expression) &&
          isIdentifier(callee.name) &&
          namespaces.has(callee.expression.text) &&
          factories.has(callee.name.text)
      return isFactory ? outer : undefined
    }
    const path = slashed(file.fileName)
    return tree
      .nodesIn(file)
      .filter(
        (node): node is ClassDeclaration | ClassExpression =>
          isClassDeclaration(node) || isClassExpression(node),
      )
      .flatMap((node): ReadonlyArray<Finding> => {
        const call = factoryCall(node)
        if (call === undefined) return []
        if (node.name === undefined)
          return [
            findingAt(RULE, file, node, "A service's class needs a name: its key is made from it."),
          ]
        const className = node.name.text
        const owner = packageOf(path.slice(0, Math.max(path.lastIndexOf("/"), 0)))
        const name = nameOf({
          packageName: owner.name,
          packageFolder: owner.folder,
          file: path,
          className,
          moduleFolders,
        })
        const [first] = call.arguments
        if (first !== undefined && isStringLiteral(first))
          return first.text === name
            ? []
            : [
                findingAt(
                  RULE,
                  file,
                  first,
                  `${className} is defined with the name ${first.getText(file)}: write "${name}" (its module and class), which serviceKeys() turns into its key.`,
                ),
              ]
        return [
          findingAt(
            RULE,
            file,
            first ?? call,
            `${className} is defined without its name: write "${name}" (its module and class) as the factory's first argument, which serviceKeys() turns into its key.`,
          ),
        ]
      })
  }
}
