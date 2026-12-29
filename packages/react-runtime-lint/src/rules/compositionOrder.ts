// composition-order on TypeScript 7: no other higher-order component between the steps, and every
// step after the other higher-order components in the pipe:
//
//   in a composer's call (Effect's `pipe`), once a step appears (a call of withComponentProviders
//   or withRootProviders), every function after it is a step too. Other higher-order components go
//   before the first step, on the view, so the steps compose one component, none between them and
//   none after them: one between hands the next step a component it cannot see into (its
//   composition kept apart, its type lost through most libraries' typings), one after hides the
//   composition from useProps and its hook.
//
// The steps' and composers' names are options, a project's own: `steps` (the providers, the root
// providers, withModuleProviders and withOffTreeComponent unset) and `composers` (pipe unset), each
// matched as a called name or a member's (`Function.pipe`, `x.pipe`). A step is a call of one
// (`withComponentProviders(PageService)`), or a name bound to such a call by a `const` in scope
// (`const withPage = withComponentProviders(PageService)`); one imported from another module reads
// as any other function.
//
// withOffTreeComponent is a step too: the components a story names off-tree, extending the
// composition as the providers do. A closer (`closers`, standalone unset) may end the pipe after
// the steps: it draws the composition, the last thing a story's pipe does (pipe(Editor,
// withOffTreeComponent(Page, { id }), standalone())). A pipe naming a component off-tree
// (`components`, withOffTreeComponent unset; its call or a name a `const` binds to one) is a
// story's and ends with a closer (drawn otherwise it names its component for nothing); a story
// split across two pipes is taken, a `const` its file alone reads, each read the value a closed
// pipe composes.
//
// A declaration (withProps, `declarations`) says the props the composed component's caller hands
// it: a type alone, which reaches withComponentProviders' function form through the component's
// type. It goes right before the first step, after any other higher-order component (whose type,
// React.memo's, keeps no declaration), and never after a step.
//
// It reads the file's syntax alone but for the names a `const` binds: the checker says which
// declaration a name read there is (a `const` of this file, or anything else), asked only for the
// names such a `const` declares, with the turn's other questions.
import {
  isCallExpression,
  isExportSpecifier,
  isIdentifier,
  isParenthesizedExpression,
  isShorthandPropertyAssignment,
  isVariableDeclaration,
  isVariableDeclarationList,
  isVariableStatement,
  NodeFlags,
  SyntaxKind,
  type CallExpression,
  type Expression,
  type Identifier,
  type Node,
  type SourceFile,
  type VariableDeclaration,
} from "@typescript/native/ast"
import { findingAt, type Finding } from "./finding.ts"
import { calleeName, declares, same, type DrawnTree } from "./tree.ts"

/** The names composition-order reads. */
export interface CompositionOrderNames {
  /** The steps: providers, root providers, module providers, off-tree components, the project's. */
  readonly steps: ReadonlySet<string>
  /** The declarations of the caller's props (withProps). */
  readonly declarations: ReadonlySet<string>
  /** The closers drawing a story's composition (standalone). */
  readonly closers: ReadonlyArray<string>
  /** The composers a composition is piped in (pipe). */
  readonly composers: ReadonlySet<string>
  /** The steps naming a component off-tree, a story's alone (withOffTreeComponent). */
  readonly components: ReadonlySet<string>
}

/** A rule's name, as findings carry it. */
const RULE = "composition-order"

/** `node` without the parentheses around it, as ESLint's tree has none. */
const unwrapped = (node: Node): Node =>
  isParenthesizedExpression(node) ? unwrapped(node.expression) : node

/** The node holding `node`, past the parentheses around it. */
const holding = (node: Node): Node =>
  isParenthesizedExpression(node.parent) ? holding(node.parent) : node.parent

/** Whether a variable's list is a `const`'s (neither `let`, `var` nor `using`). */
const isConst = (declaration: VariableDeclaration): boolean =>
  isVariableDeclarationList(declaration.parent) &&
  (declaration.parent.flags & NodeFlags.Const) !== 0 &&
  (declaration.parent.flags & NodeFlags.Using) === 0

/** The name a call calls, when it is one of `names`. */
const calledOf = (node: Node, names: ReadonlySet<string>): string | undefined => {
  const call = unwrapped(node)
  if (!isCallExpression(call)) return undefined
  const name = calleeName(call)
  return name !== undefined && names.has(name) ? name : undefined
}

/** A composer's argument shortened for a message. */
const shown = (text: string): string => (text.length > 40 ? `${text.slice(0, 39)}…` : text)

/** composition-order's judge: the findings of the composers' calls in a file. */
export const compositionOrder = (
  tree: DrawnTree,
  { steps, declarations, closers, composers, components }: CompositionOrderNames,
): ((file: SourceFile) => Promise<ReadonlyArray<Finding>>) => {
  const closer = new Set(closers)
  /** Whether a composer's call ends with a closer: a story's pipe, drawing what it composes. */
  const closed = (call: CallExpression): boolean => {
    const last = call.arguments.at(-1)
    return last !== undefined && calledOf(last, closer) !== undefined
  }

  return async (file) => {
    if ([...composers].every((name) => !file.text.includes(name))) return []
    const nodes = tree.nodesIn(file)
    const composing = nodes.filter(
      (node): node is CallExpression => calledOf(node, composers) !== undefined,
    )
    if (composing.length === 0) return []

    // The `const`s of the file bound to a step's call: the only names a step is read through.
    const stepConsts = nodes.filter(
      (node): node is VariableDeclaration & { readonly name: Identifier } =>
        isVariableDeclaration(node) &&
        isIdentifier(node.name) &&
        isConst(node) &&
        node.initializer !== undefined &&
        calledOf(node.initializer, steps) !== undefined,
    )
    const stepNames = new Set(stepConsts.map((declaration) => declaration.name.text))
    /** The step a name read at `name` is bound to by a `const` in scope. */
    const namedStep = async (name: Identifier): Promise<string | undefined> => {
      if (!stepNames.has(name.text)) return undefined
      const symbol = await tree.localSymbolOf(name)
      if (symbol?.declarations.length !== 1) return undefined
      const [handle] = symbol.declarations
      if (handle?.kind !== SyntaxKind.VariableDeclaration) return undefined
      // The declaration the checker names: one of the file's step `const`s, or another.
      const node = await tree.nodeOf(handle)
      const declaration =
        node?.getSourceFile().fileName === file.fileName
          ? stepConsts.find((one) => same(one, node))
          : undefined
      return declaration?.initializer === undefined
        ? undefined
        : calledOf(declaration.initializer, steps)
    }
    /** The step an argument is: a step's call, or a name a `const` binds to one. */
    const stepOf = async (argument: Node): Promise<string | undefined> => {
      const bare = unwrapped(argument)
      if (isCallExpression(bare)) return calledOf(bare, steps)
      return isIdentifier(bare) ? namedStep(bare) : undefined
    }
    /**
     * Whether a composer's call is a story's first half: a `const`'s value, not exported, every
     * read of it in its file the value a story's pipe composes (`pipe(base, standalone())`).
     */
    const closedLater = async (call: CallExpression): Promise<boolean> => {
      const declaration = holding(call)
      if (
        !isVariableDeclaration(declaration) ||
        declaration.initializer === undefined ||
        !same(unwrapped(declaration.initializer), call) ||
        !isIdentifier(declaration.name) ||
        !isConst(declaration) ||
        !isVariableStatement(declaration.parent.parent) ||
        (declaration.parent.parent.modifiers?.some(
          (modifier) => modifier.kind === SyntaxKind.ExportKeyword,
        ) ??
          false)
      )
        return false
      const { name } = declaration
      const named = nodes.filter(
        (node): node is Identifier =>
          isIdentifier(node) && node.text === name.text && !same(node, name),
      )
      // Read as a property's shorthand or exported by name: read as no story's pipe.
      if (
        named.some(
          (node) =>
            (isShorthandPropertyAssignment(node.parent) && same(node.parent.name, node)) ||
            (isExportSpecifier(node.parent) &&
              same(node.parent.propertyName ?? node.parent.name, node)),
        )
      )
        return false
      const candidates = named.filter((node) => !declares(node))
      const [own, ...symbols] = await Promise.all(
        [name, ...candidates].map(async (node) => tree.localSymbolOf(node)),
      )
      if (own === undefined) return false
      const reads = candidates.filter((_, index) => symbols[index]?.id === own.id)
      if (reads.length === 0) return false
      const answers = await Promise.all(
        reads.map(async (identifier) => {
          const used = holding(identifier)
          const [first] = isCallExpression(used) ? used.arguments : []
          return (
            isCallExpression(used) &&
            first !== undefined &&
            same(unwrapped(first), identifier) &&
            calledOf(used, composers) !== undefined &&
            (closed(used) || (await closedLater(used)))
          )
        }),
      )
      return answers.every(Boolean)
    }

    /** An argument as a message shows it. */
    const hoc = (argument: Node): string => shown(argument.getText(file))
    /** The findings of one composer's call. */
    const judged = async (call: CallExpression): Promise<ReadonlyArray<Finding>> => {
      const functions: ReadonlyArray<Expression> = call.arguments
      const stepsOf = await Promise.all(functions.map(stepOf))
      // A component named off-tree, in a pipe drawing no story: refused where it is named.
      const story = closed(call) || (await closedLater(call))
      const unclosed = story
        ? []
        : functions
            .filter((_, at) => components.has(stepsOf[at] ?? ""))
            .map((argument) =>
              findingAt(
                RULE,
                file,
                argument,
                `${hoc(argument)} works only in a story: close the pipe with ${closers[0] ?? "standalone"}().`,
              ),
            )
      // The value composed comes first in pipe(value, f, g) and never after a step, so every
      // argument is read alike, which covers a method's x.pipe(f, g) too.
      const first = stepsOf.findIndex((step) => step !== undefined)
      const step = first === -1 ? undefined : (stepsOf[first] ?? "withComponentProviders")
      // After the first step: steps alone, and a closer last; a declaration and anything else
      // each refused.
      const closing = (argument: Node, at: number): boolean =>
        at === functions.length - 1 && calledOf(argument, closer) !== undefined
      const afterStep =
        step === undefined
          ? []
          : functions
              .filter(
                (argument, at) => at > first && stepsOf[at] === undefined && !closing(argument, at),
              )
              .map((argument) =>
                findingAt(
                  RULE,
                  file,
                  argument,
                  calledOf(argument, declarations) === undefined
                    ? `${hoc(argument)} comes after a ${step} step: other higher-order components go before the first step in the pipe, so the steps compose one component (one between them hands the next a component it cannot see into, one after them hides the composition from useProps and its hook).`
                    : `${hoc(argument)} declares the caller's props: it goes right before the first step, not after a ${step} step.`,
                ),
              )
      // Before it: nothing but declarations between a declaration and the first step.
      const before = step === undefined ? functions : functions.slice(0, first)
      const declared = before.findIndex(
        (argument) => calledOf(argument, declarations) !== undefined,
      )
      const declaration = before[declared]
      const declaring =
        declaration === undefined ? undefined : (calledOf(declaration, declarations) ?? "withProps")
      const afterDeclaration =
        declaring === undefined
          ? []
          : before
              .slice(declared + 1)
              .filter((argument) => calledOf(argument, declarations) === undefined)
              .map((argument) =>
                findingAt(
                  RULE,
                  file,
                  argument,
                  `${hoc(argument)} comes after ${declaring}: it goes before it, so what ${declaring} declares reaches the steps' types (a higher-order component between keeps none of it).`,
                ),
              )
      return [...unclosed, ...afterStep, ...afterDeclaration]
    }

    const found = await Promise.all(composing.map(judged))
    return found.flat()
  }
}
