# Job 2 — Un-stub the TS senior type surfaces

All five targets un-stubbed (08 committed separately). In each, the src stub pre-wrote the
exact type surface the exercise exists to teach; it now ships a loose placeholder + TODO so
the learner authors the surface and the `*.test-d.ts` suite constrains their types. The
package typecheck gate (`tsc -p tsconfig.build.json`, which includes runtime `.test.ts`)
stays green because the placeholders keep runtime tests compiling; the `.test-d.ts` suites
fail on the stub (correct unsolved state) and pass on the reference.

| Exercise | Removed | Placeholder that keeps the gate green | Runtime-test annotations |
|---|---|---|---|
| 08-typed-compose | all ~26 pipe/flow/pipeAsync overloads | impl sigs only; `pipeAsync` widened to `Array<(input:any)=>any>` | 1 (nested reduce in a `flow` test) |
| 01-generic-collections | `partition` 2-overload guard signature; `Partial<Record>` returns | impl `[T[],T[]]`; `Record<K,T[]>`/`Record<K,T>` (non-Partial) | 0 |
| 04-discriminated-unions | `RemoteData`/`RemoteEvent` unions, `Handlers` param types, `isSettled` guard predicate | loose `{status:string}&Record`, `{type:string}&Record`, `(...args:any[])=>R`, `boolean` | 0 |
| 06-typed-event-emitter | all generic method signatures (`K extends keyof Events`) | `event:string` + `...args:any[]` + `Promise<any[]>` | 0 |
| 07-branded-types | `Brand` nominal tag; `NoInfer` on `add` | `Brand<T,B> = T`; `add`'s `b: Money<C>` (no NoInfer) | 0 |

**Kept, deviating from the plan for 04**: `assertNever` and the four leaf state interfaces
(`IdleState`/`LoadingState`/`SuccessState`/`FailureState`). `assertNever` is imported and
tested directly by the runtime suite (removing it breaks the import); the leaf interfaces
are the domain vocabulary the learner composes the union *from* (the transition logic and
the union/handler/guard TYPES are what they now author). Removing them would force rewriting
the runtime test, out of scope for an un-stub.

**Verification**: for every exercise — `pnpm --filter @interview/03-typescript typecheck`
green with the stub; `TEST_TARGET=solution` green; default (src) run fails the `.test-d.ts`
assertions (unsolved). Whole package together: 56 files / 445 tests green, no type errors.

**Constraint honored**: every src was still an untouched `Not implemented` stub before
editing (verified by grep). None had student work.
