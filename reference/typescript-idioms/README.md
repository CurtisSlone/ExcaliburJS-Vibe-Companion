# TypeScript idioms (reference reading)

**This is reference, not build material.** These files exist so you can *recognize* good TypeScript when an
AI generates it — the patterns that separate genuinely-typed code from `any`-soup that only looks typed.
Don't paste a hand-written `Stack` into your app; a native array already does that. Read these for the
**shape**.

| File | The idiom to take away |
|---|---|
| `generic-class.ts` | A generic class (`class X<T>`) with private state, guard clauses that `throw`, and honest return types (`T \| null`). |
| `interface-as-contract.ts` | An `interface` names the shape something must have; classes `implement` it; code depends on the contract, not the implementation. The most useful idiom for keeping a growing app sane. |

## How to use these

When you're reading code your AI wrote and aren't sure it's well-typed, compare against these tells:
generics instead of `any`, interfaces defining contracts, return types that admit "maybe nothing,"
encapsulated state. Tie-in lesson: `../../lessons/foundations/` (reading AI code) and the TypeScript-first
parts of `../../lessons/full-stack/`.

## Provenance

Harvested from [The Algorithms / TypeScript](https://github.com/TheAlgorithms/TypeScript) (MIT). The full
repo is an algorithms catalog — deliberately we took only these two *idiom* examples, not the algorithms
themselves (the school's rule: no academic detours).
