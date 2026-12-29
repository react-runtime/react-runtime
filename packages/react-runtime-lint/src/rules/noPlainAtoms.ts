// no-plain-atoms on TypeScript 7: no plain atoms in any service (root, module and component
// providers alike: ScopedRuntime is available in all of them, bound to the service's lifecycle),
// every atom constructor restricted to the runtime, whose types are generated from Atom's so they
// never diverge:
//
//   inside a service's `make` (the last argument of `Service<X>()("X", make)` or
//   `Service<X>()("X", providers, make)`), no function of effect-atom's Atom module is called but
//   its readers and writers (READERS: get, set, refresh, mount, ...). Every atom the service makes
//   comes from the runtime `make` reads (`yield* ScopedRuntime`), which has every constructor of
//   the Atom module beside effect-atom's runtime methods, each answering an Effect of what it makes
//   (`yield* runtime.make(0)`, `runtime.writable`, `runtime.fnSync`, `runtime.family`,
//   `runtime.atom` of an Effect reading services): what its atoms read joins the service's
//   requirements, and its synchronous atoms stay synchronous. Atom's runtimes (Atom.runtime,
//   Atom.context) are refused too: a service's atoms run on the runtime its make reads.
//
// Its readers and writers are listed rather than its constructors, so a constructor a later effect
// adds is refused, as the runtime's generated type hands it on (scripts/generate.ts derives it from
// Atom's declarations). The Atom module is read through its imports: `import { Atom } from
// "effect/reactivity"` (by any local name), a namespace import of "effect/reactivity/Atom", or one
// of its functions imported by name. The factories are an option, `factories` (Service unset),
// matched by the name called.
//
// Atom.keepAlive and Atom.setIdleTTL are refused with words of their own, called or handed on
// uncalled (`.pipe(Atom.keepAlive)`), as they type-check and run on any atom: a service's atoms
// live as long as its instance (compose/kept.ts; releaseWhenUnread lets one go sooner), and
// effect-atom keeps an atom made so after its last reader, past the instance, with what it reads.
// The runtime hands neither on (compose/runtime.ts' OUTLIVING) and kept.ts refuses one in a shape
// as the service is built; this says so where it is written, an atom read only inside the make
// included.
//
// A name is the import's only where the checker says so (a local `Atom` is another), asked only
// for the names the file's imports of the Atom module bind, with the turn's other questions.
import {
  findAncestor,
  isCallExpression,
  isIdentifier,
  isImportDeclaration,
  isImportSpecifier,
  isNamedImports,
  isNamespaceImport,
  isPropertyAccessExpression,
  isStringLiteral,
  type Identifier,
  type ImportSpecifier,
  type NamespaceImport,
  type Node,
  type SourceFile,
} from "@typescript/native/ast"
import { findingAt, type Finding } from "./finding.ts"
import { calleeName, declares, same, type DrawnTree } from "./tree.ts"

/** A rule's name, as findings carry it. */
const RULE = "no-plain-atoms"

/**
 * The Atom module's functions keeping an atom past its last reader: refused in any service's make.
 */
const OUTLIVING: ReadonlySet<string> = new Set(["keepAlive", "setIdleTTL"])

/**
 * The Atom module's functions that make no atom (effect 4.1.5's reactivity/Atom): its readers and
 * writers, and the registry's initial value pairs, called directly; every other is the runtime's.
 */
const READERS: ReadonlySet<string> = new Set([
  "batch",
  "get",
  "getResult",
  "getServerValue",
  "initialValue",
  "isAtom",
  "isSerializable",
  "isWritable",
  "modify",
  "mount",
  "refresh",
  "set",
  "toStream",
  "toStreamResult",
  "update",
])

/** The module the Atom namespace is imported from, and the Atom module itself. */
const NAMESPACE_SOURCE = "effect/reactivity"
const MODULE_SOURCE = "effect/reactivity/Atom"

/** What an import binding names: its declaration's source, the name it imports, and its node. */
interface Imported {
  readonly source: string
  /** The name it imports, `*` for a namespace. */
  readonly imported: string
  readonly binding: ImportSpecifier | NamespaceImport
}

/** The named and namespace imports of `file`, by their local names. */
const importsOf = (file: SourceFile): ReadonlyMap<string, Imported> =>
  new Map(
    file.statements.flatMap((statement): ReadonlyArray<readonly [string, Imported]> => {
      if (!isImportDeclaration(statement) || !isStringLiteral(statement.moduleSpecifier)) return []
      const source = statement.moduleSpecifier.text
      const bindings = statement.importClause?.namedBindings
      if (bindings === undefined) return []
      if (isNamespaceImport(bindings))
        return [[bindings.name.text, { source, imported: "*", binding: bindings }]]
      return isNamedImports(bindings)
        ? bindings.elements.map((element) => [
            element.name.text,
            { source, imported: (element.propertyName ?? element.name).text, binding: element },
          ])
        : []
    }),
  )

/**
 * A `factories` call's `make`: the last argument of `F<X>()("X", make)` (or of `("X", providers,
 * make)`).
 */
const makeOf = (node: Node, factories: ReadonlySet<string>): Node | undefined => {
  if (!isCallExpression(node) || !isCallExpression(node.expression)) return undefined
  const name = calleeName(node.expression)
  return name !== undefined && factories.has(name) && node.arguments.length >= 2
    ? node.arguments.at(-1)
    : undefined
}

/** Whether `node` is the function a call calls. */
const isCalled = (node: Node): boolean =>
  isCallExpression(node.parent) && same(node.parent.expression, node)

/** Whether `inner` lies inside `outer`, by their spans. */
const within = (inner: Node, outer: Node): boolean =>
  inner.pos >= outer.pos && inner.end <= outer.end

/** Whether `node` is inside the make of one of `factories`' calls holding it. */
const inMake = (node: Node, factories: ReadonlySet<string>): boolean =>
  findAncestor(node.parent, (holder) => {
    const make = makeOf(holder, factories)
    return make !== undefined && within(node, make)
  }) !== undefined

/** no-plain-atoms' judge: the findings of the Atom functions a file's services' makes name. */
export const noPlainAtoms =
  (
    tree: DrawnTree,
    factories: ReadonlySet<string>,
  ): ((file: SourceFile) => Promise<ReadonlyArray<Finding>>) =>
  async (file) => {
    if (!file.text.includes(NAMESPACE_SOURCE)) return []
    const imports = importsOf(file)
    if (
      [...imports.values()].every(
        (one) => one.source !== NAMESPACE_SOURCE && one.source !== MODULE_SOURCE,
      )
    )
      return []

    /** What a name read at `node` imports, when the checker says an import binds it. */
    const imported = async (node: Identifier): Promise<Imported | undefined> => {
      const found = imports.get(node.text)
      if (found === undefined) return undefined
      const symbol = await tree.localSymbolOf(node)
      const [handle] = symbol?.declarations ?? []
      const declaration = handle === undefined ? undefined : await tree.nodeOf(handle)
      return declaration?.getSourceFile().fileName === file.fileName &&
        same(declaration, found.binding)
        ? found
        : undefined
    }

    /**
     * The Atom function `node` names (`Atom.x`, a namespace's `x`, an `x` imported by name), by its
     * name.
     */
    const atomFunction = async (node: Node): Promise<string | undefined> => {
      if (isIdentifier(node)) {
        const found = await imported(node)
        return found?.source === MODULE_SOURCE && found.imported !== "*"
          ? found.imported
          : undefined
      }
      if (
        !isPropertyAccessExpression(node) ||
        !isIdentifier(node.expression) ||
        !isIdentifier(node.name)
      )
        return undefined
      const found = await imported(node.expression)
      const atom =
        (found?.source === NAMESPACE_SOURCE && found.imported === "Atom") ||
        (found?.source === MODULE_SOURCE && found.imported === "*")
      return atom ? node.name.text : undefined
    }

    /** `node`, naming an Atom function keeping an atom past its instance, refused in a make. */
    const outliving = (node: Node, name: string): ReadonlyArray<Finding> =>
      OUTLIVING.has(name) && inMake(node, factories)
        ? [
            findingAt(
              RULE,
              file,
              node,
              `Atom.${name} in a service's make: a service's atoms live as long as its instance, held from their first read until it closes (releaseWhenUnread lets one go sooner), and effect-atom keeps an atom made keepAlive, or given an idle time to live, after its last reader, past the instance, with what it reads.`,
            ),
          ]
        : []

    const nodes = tree.nodesIn(file)
    const found = await Promise.all(
      nodes.map(async (node): Promise<ReadonlyArray<Finding>> => {
        // A call of an Atom function.
        if (isCallExpression(node)) {
          const name = await atomFunction(node.expression)
          if (name === undefined) return []
          if (OUTLIVING.has(name)) return outliving(node.expression, name)
          return !READERS.has(name) && inMake(node, factories)
            ? [
                findingAt(
                  RULE,
                  file,
                  node.expression,
                  `Atom.${name} in a service: its atoms are made through the runtime its make reads (const runtime = yield* ScopedRuntime, then yield* runtime.${name}(...) where the runtime has it; runtime.atom for an Effect's), Atom's readers and writers alone called directly.`,
                ),
              ]
            : []
        }
        // Handed on uncalled (`.pipe(Atom.keepAlive)`): a namespace's member...
        if (isPropertyAccessExpression(node)) {
          if (isCalled(node)) return []
          const name = await atomFunction(node)
          return name === undefined ? [] : outliving(node, name)
        }
        // ...or a function imported by name, at each of its references.
        if (isIdentifier(node) && !isCalled(node) && !declares(node)) {
          const binding = imports.get(node.text)
          if (
            binding?.source !== MODULE_SOURCE ||
            !isImportSpecifier(binding.binding) ||
            !OUTLIVING.has(binding.imported)
          )
            return []
          const name = await atomFunction(node)
          return name === undefined ? [] : outliving(node, name)
        }
        return []
      }),
    )
    return found
      .flat()
      .toSorted(
        (left, right) =>
          left.start.line - right.start.line || left.start.character - right.start.character,
      )
  }
