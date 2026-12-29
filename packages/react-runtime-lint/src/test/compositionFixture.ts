// The fixture of composition-order, service-name and no-plain-atoms: a typed project, judged by the
// rule tests on TypeScript 7 (src/rules). Each case is a file of its own, its head declaring or
// importing what it calls, so a finding's line is the case's line past the head.

/** What every composition-order case declares, so the files name what they call. */
const ORDER_HEAD: ReadonlyArray<string> = [
  "declare const pipe: (...functions: Array<unknown>) => unknown",
  "declare const Function: { pipe: (...functions: Array<unknown>) => unknown }",
  "declare const withComponentProviders: (...parts: Array<unknown>) => (component: unknown) => unknown",
  "declare const withRootProviders: (...parts: Array<unknown>) => (component: unknown) => unknown",
  "declare const withModuleProviders: (...parts: Array<unknown>) => (component: unknown) => unknown",
  "declare const withPage: (...parts: Array<unknown>) => (component: unknown) => unknown",
  "declare const withMine: (...parts: Array<unknown>) => (component: unknown) => unknown",
  "declare const withOffTreeComponent: (...parts: Array<unknown>) => (component: unknown) => unknown",
  "declare const standalone: () => (component: unknown) => unknown",
  "declare const memo: (component: unknown) => unknown",
  "declare const withProps: () => (component: unknown) => unknown",
  "declare const observer: (component: unknown) => unknown",
  "declare const View: unknown",
  "declare const A: unknown",
  "declare const B: unknown",
]

/** What every no-plain-atoms case imports and declares. */
const ATOMS_HEAD: ReadonlyArray<string> = [
  'import { Effect, SubscriptionRef } from "effect"',
  'import { Atom } from "effect/reactivity"',
  'import * as AtomModule from "effect/reactivity/Atom"',
  'import { family, keepAlive } from "effect/reactivity/Atom"',
  "declare const Service: <A>() => (key: string, make: unknown) => new () => A",
  "declare const Factory: <A>() => (key: string, make: unknown) => new () => A",
  "declare const ScopedRuntime: Effect.Effect<Record<string, (a: unknown) => unknown>>",
]

/** What every service-name case imports and declares. */
const NAMES_HEAD: ReadonlyArray<string> = [
  'import { Context, Effect } from "effect"',
  'import * as React from "@react-runtime/core"',
  "declare const Service: <A, S = never>() => (name?: string, make?: unknown) => new () => A",
  "declare const Service: <A, S = never>() => (name?: string, make?: unknown) => new () => A",
]

/** The heads' lengths, a finding's line less which is the case's. */
export const HEADS = Object.freeze({
  order: ORDER_HEAD.length,
  atoms: ATOMS_HEAD.length,
  names: NAMES_HEAD.length,
})

/** A case's file: its head, then its lines. */
const caseOf = (head: ReadonlyArray<string>, lines: ReadonlyArray<string>): string =>
  [...head, ...lines, ""].join("\n")

/** The composition-order cases, by file. */
export const ORDER_CASES = Object.freeze({
  "src/order/before.ts": [
    "export const before = pipe(View, observer, (c: unknown) => memo(c), withComponentProviders(A), withComponentProviders(B))",
    "export const plain = pipe(View, observer, memo)",
    "export const alone = pipe(View, withComponentProviders(A))",
    "const withB = withComponentProviders(B)",
    "export const named = pipe(View, memo, withB)",
  ],
  "src/order/between.ts": [
    "export const between = pipe(View, withComponentProviders(A), memo, withComponentProviders(B))",
    "export const after = pipe(View, withComponentProviders(A), withComponentProviders(B), (c: unknown) => memo(c))",
    "export const member = Function.pipe(View, withComponentProviders(B), observer)",
    "export const method = { pipe }.pipe(withComponentProviders(A), observer, withComponentProviders(B))",
    "const withA = withComponentProviders(A)",
    "export const named = pipe(View, withA, memo)",
  ],
  "src/order/component.ts": [
    "export const together = pipe(View, observer, withComponentProviders(A), withComponentProviders())",
    "export const alone = pipe(View, withProps(), withComponentProviders(A, B))",
    "export const between = pipe(View, withComponentProviders(A), memo, withComponentProviders(B))",
    "export const after = pipe(View, withComponentProviders(A), observer)",
    "export const declared = pipe(View, withComponentProviders(A), withProps())",
  ],
  "src/order/root.ts": [
    "export const together = pipe(View, observer, withRootProviders(A), withComponentProviders(B))",
    "export const between = pipe(View, withRootProviders(A), memo, withComponentProviders(B))",
    "export const after = pipe(View, withRootProviders([A, B]), observer)",
  ],
  "src/order/offTree.ts": [
    "export const declared = pipe(View, withModuleProviders(A), withComponentProviders(B))",
    "export const story = pipe(View, withRootProviders(A), withOffTreeComponent(B, {}), standalone())",
    "export const between = pipe(View, withModuleProviders(A), memo, withComponentProviders(B))",
    "export const notLast = pipe(View, withModuleProviders(A), standalone(), withComponentProviders(B))",
    "export const closed = pipe(View, standalone())",
  ],
  "src/order/props.ts": [
    "export const right = pipe(View, observer, withProps(), withComponentProviders(A), withComponentProviders(B))",
    "export const alone = pipe(View, withProps())",
    "export const after = pipe(View, withComponentProviders(A), withProps())",
    "export const between = pipe(View, withProps(), memo, withComponentProviders(A))",
    "export const last = pipe(View, withProps(), observer)",
  ],
  "src/order/story.ts": [
    "export const story = pipe(View, withOffTreeComponent(B, {}), standalone())",
    "export const open = pipe(View, withOffTreeComponent(B, {}))",
    "const withB = withOffTreeComponent(B)",
    "export const named = pipe(View, withB, standalone())",
    "export const namedOpen = pipe(View, withComponentProviders(A), withB)",
    "const base = pipe(View, withOffTreeComponent(A))",
    "export const split = pipe(base, standalone())",
    "const drawn = pipe(View, withOffTreeComponent(A))",
    "export const used = [drawn]",
  ],
  "src/order/own.ts": [
    "export const page = pipe(View, withPage(A), memo)",
    "export const mine = pipe(View, withMine(A), memo)",
  ],
})

/** The no-plain-atoms cases, by file. */
export const ATOM_CASES = Object.freeze({
  "src/atoms/constructors.ts": [
    'export class Picker extends Service<Picker>()("Picker",',
    "  Effect.gen(function* () {",
    '    const picked = Atom.make("none")',
    "    const label = Atom.make((get) => get(picked))",
    "    const pick = Atom.fnSync((name: string, get) => get.set(picked, name))",
    "    const byKey = family((key: string) => AtomModule.make(key))",
    '    const later = Atom.debounce(picked, "200 millis")',
    "    return { picked, label, pick, byKey, later }",
    "  }),",
    ") {}",
  ],
  "src/atoms/decorators.ts": [
    'export class Picker extends Service<Picker>()("Picker",',
    "  Effect.gen(function* () {",
    "    const runtime = yield* ScopedRuntime",
    '    const picked = yield* runtime.make("none")',
    '    const labelled = Atom.withLabel(picked, "picked")',
    "    const inner = Atom.context({})",
    "    const read = Atom.get(picked)",
    '    Atom.set(picked, "none")',
    "    return { picked, labelled, inner, read, reset: Atom.Reset }",
    "  }),",
    ") {}",
  ],
  "src/atoms/runtime.ts": [
    'export class Picker extends Service<Picker>()("Picker",',
    "  Effect.gen(function* () {",
    "    const runtime = yield* ScopedRuntime",
    '    const picked = yield* runtime.subscriptionRef(SubscriptionRef.make("none"))',
    '    return { picked: yield* runtime.withLabel(picked, "picked"), reset: Atom.Reset }',
    "  }),",
    ") {}",
    'export class Shared extends Service<Shared>()("Shared", Effect.sync(() => ({ a: Atom.make(1) }))) {}',
    "export const outside = Atom.make(2)",
  ],
  "src/atoms/outliving.ts": [
    'export class Picker extends Service<Picker>()("Picker",',
    "  Effect.gen(function* () {",
    "    const runtime = yield* ScopedRuntime",
    '    const picked = yield* runtime.make("none")',
    "    const kept = picked.pipe(Atom.keepAlive)",
    '    const lingering = AtomModule.setIdleTTL(picked, "1 minute")',
    "    return { kept, lingering }",
    "  }),",
    ") {}",
    'export class Shared extends Service<Shared>()("Shared", Effect.sync(() => ({ a: Atom.keepAlive(Atom.make(1)), b: [Atom.make(2)].map(keepAlive) }))) {}',
    "export const outside = Atom.keepAlive(Atom.make(2)).pipe(keepAlive)",
  ],
  "src/atoms/local.ts": [
    "declare const Local: { make: (a: unknown) => unknown }",
    'export class Picker extends Service<Picker>()("Picker",',
    "  Effect.sync(() => { const Atom = Local; return { a: Atom.make(1) } }),",
    ") {}",
    'export class Mine extends Factory<Mine>()("Mine", Effect.sync(() => ({ a: Atom.make(1) }))) {}',
  ],
})

/** The service-name cases, by file: the Board module's, a root service's and the package's own. */
export const NAME_CASES = Object.freeze({
  "src/modules/Maker/modules/Board/Board.service.ts": [
    'export class BoardService extends Service<BoardService>()("Board/BoardService", Effect.succeed({})) {}',
    'export abstract class Clock extends Service<Clock, { n: number }>()("Board/Clock") {}',
    'export class Panel extends React.Service<Panel>()("Board/Panel", Effect.succeed({})) {}',
    'export class Tag extends Context.Service<Tag, { n: number }>()("app/Tag") {}',
  ],
  "src/modules/Maker/modules/Board/Other.service.ts": [
    'export class BoardService extends Service<BoardService>()("BoardService", Effect.succeed({})) {}',
    'export class Clock extends Service<Clock>()("app/Maker/modules/Board/Clock", Effect.succeed({})) {}',
    'export class Panel extends Service<Panel>()("Maker/Panel", Effect.succeed({})) {}',
  ],
  "src/modules/Maker/modules/Board/Unnamed.service.ts": [
    "export class BoardService extends Service<BoardService>()(Effect.succeed({})) {}",
    "export abstract class Clock extends Service<Clock, { n: number }>()() {}",
    'export const Anonymous = class extends Service<unknown>()("Board/Anonymous") {}',
  ],
  "src/services/catalog/CatalogService.ts": [
    'export class CatalogService extends Service<CatalogService>()("x", Effect.succeed({})) {}',
  ],
  "src/AppService.ts": [
    'export class AppService extends Service<AppService>()("x", Effect.succeed({})) {}',
  ],
})

/** The fixture's files: a package named `app`, every case a file of it. */
export const compositionFiles: Readonly<Record<string, string>> = Object.freeze({
  "package.json": JSON.stringify({ name: "app", type: "module" }),
  "tsconfig.json": JSON.stringify({
    compilerOptions: {
      strict: true,
      noEmit: true,
      target: "ES2023",
      module: "ESNext",
      moduleResolution: "Bundler",
      skipLibCheck: true,
    },
    include: ["src/**/*.ts"],
  }),
  ...Object.fromEntries(
    Object.entries(ORDER_CASES).map(([file, lines]) => [file, caseOf(ORDER_HEAD, lines)]),
  ),
  ...Object.fromEntries(
    Object.entries(ATOM_CASES).map(([file, lines]) => [file, caseOf(ATOMS_HEAD, lines)]),
  ),
  ...Object.fromEntries(
    Object.entries(NAME_CASES).map(([file, lines]) => [file, caseOf(NAMES_HEAD, lines)]),
  ),
})
