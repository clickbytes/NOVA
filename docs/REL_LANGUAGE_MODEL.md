# REL Language Model: Current Core, Proposed Notation, and Examples

**Status:** working model description, not a normative language specification. The repository contains several related prototypes, not one integrated REL interpreter. This document distinguishes executable behavior from proposed human-readable notation.

## 1. Research goal and current boundary

REL investigates whether computations can be represented as compositions of simple objects, relations, and state transformations. The working design goal is a small, domain-independent core. Domain laws should be definitions or input data layered over that core, not privileged instructions such as `SolveMaze` or `CalculateOrbit`.

This is a research goal, not an established result. In particular, the current artifacts do not establish that all prototypes share one semantics, that REL is Turing-complete, or that REL improves complexity bounds for any problem class.

## 2. Conceptual model

A configuration consists of distinguishable information and relations among it. A transformation proposes a new configuration from an existing one. An observer may inspect a configuration or a run, for example to test a goal or enforce a step budget.

A useful mathematical abstraction is:

```text
State S       a finite mapping from field names to values
Expression e  a literal, a reference into S, or an operation over expressions
Rule set R    distinct target fields paired with expressions
Step(S, R)    evaluate every expression against the same source S, then commit writes together
```

This abstraction describes the `rel-motion-core.js` executor. It does not by itself define all prototypes in the repository.

### Current snapshot-rewrite semantics

For each target field `x` assigned expression `e`:

1. Read every reference in `e` from the source snapshot `S`.
2. Evaluate `e` using the supported host operations.
3. Place the result in a proposed state `S'`, initially copied from `S`.
4. Commit all proposed writes as the returned state.

The executor rejects unknown source fields, unknown targets, duplicate targets, malformed expressions, and non-finite numeric results. Within one rule set, an update does not observe another update from the same set. A later call to `execute` sees the state returned by the prior call. This gives a clear distinction between simultaneous updates inside a phase and sequential composition of phases.

The baseline AST supports finite numeric literals, field references, and binary `add`, `multiply`, and `divide`. An experimental fork adds Boolean literals, strict equality, and lazy `choose(condition, whenTrue, whenFalse)`. A separate fork accepts BigInt literals and exact BigInt arithmetic. Neither fork has a parser for REL text, and neither is yet the normative shared runtime for all prototypes.

The compiled counter fragment combines the conditional and BigInt forks. It uses JavaScript objects as an AST representation, with a JavaScript compiler building the expression tree. This is an executable encoding of the fragment, not a textual REL grammar.

## 3. Executable AST examples

The following JavaScript constructs an update from position and velocity. The code is executable against `rel-motion-core.js`:

```js
const R = require('./rel-motion-core.js');
const add = (a, b) => R.op('add', a, b);
const mul = (a, b) => R.op('multiply', a, b);
const x = R.ref('position');
const v = R.ref('velocity');

const result = R.execute(
  { position: 0, velocity: 2, time: 0 },
  [
    ['position', add(x, mul(v, 3))],
    ['time', 3]
  ]
);
// result.state = { position: 6, velocity: 2, time: 3 }
```

Both right-hand sides read the original state. If one rule attempted to write `position` twice, execution would fail rather than silently choose a winner.

### Sequential composition

A constant-acceleration update can be written as two phases. The second phase receives the first phase's returned state:

```js
const state0 = { position: 0, velocity: 2, acceleration: 2, time: 0, interval: 1 };
const phase1 = R.execute(state0, [
  ['velocity', add(R.ref('velocity'), mul(R.ref('acceleration'), R.ref('interval')))]
]).state;
const phase2 = R.execute(phase1, [
  ['position', add(R.ref('position'), mul(R.ref('velocity'), R.ref('interval')))],
  ['time', add(R.ref('time'), R.ref('interval'))]
]).state;
```

This is explicit Euler ordering: position uses the updated velocity because it is a later phase. A midpoint method needs further phases and a documented numerical rule. Composition is not automatically equivalent to simultaneous evaluation.

### Conditional expression and a counter branch

The conditional AST fork evaluates `choose` lazily. This example compiles a three-instruction counter program and executes one transition from both the zero and positive branches:

```js
const C = require('./rel-counter-compiler.js');
const R = require('./rel-motion-core-bigint.js');

const program = [
  { op: 'decjz', counter: 'c1', zero: 1, nonzero: 2 },
  { op: 'halt' },
  { op: 'halt' }
];
const rules = C.compile(program, R, true);

const zero = R.execute({ pc: 0, c1: 0n, c2: 0n }, rules).state;
// { pc: 1, c1: 0n, c2: 0n }

const positive = R.execute({ pc: 0, c1: 1n, c2: 0n }, rules).state;
// { pc: 2, c1: 0n, c2: 0n }
```

Both updates read the original snapshot. In the zero branch, the counter is preserved. In the positive branch, the counter is decremented and the nonzero target is selected. `pc` is represented by a JavaScript Number in this implementation, while counters are BigInt. The compiler's convenience `run` function always starts at `pc = 0`; calling `compile` and the executor directly permits a caller-supplied valid `pc`.

## 4. Proposed human-readable notation

The following is a design sketch from the handoff, **not syntax accepted by a parser**:

```text
Double(A) : Add(A, A)
Quadruple(A) : Double(Double(A))

Body : (Mass : 2, Position : 0, Velocity : 10)
Environment : (Resistance : 1)

Drag(B, E) : -E.Resistance * B.Velocity
Acceleration(B, E) : Drag(B, E) / B.Mass
```

In this sketch, `Name(args) : expression` defines a reusable function and a record groups related fields. The punctuation `:` is overloaded between definitions and field bindings; a real grammar must remove or explicitly resolve that ambiguity. Unary minus, field selection, named function calls, records, and function parameters are not supported by the current motion AST.

A possible explicit update sketch is:

```text
Advance(B, A, dt) : (
    Position : B.Position + (B.Velocity + A * dt / 2) * dt
    Velocity : B.Velocity + A * dt
    Mass : B.Mass
)
```

This is exact for constant acceleration over the interval. When acceleration depends on velocity or position, this expression alone is not a midpoint integrator: the force must be reevaluated at the predicted midpoint state. That domain method must be stated and tested separately.

## 5. Composition vocabulary: candidates, not implemented primitives

These names are useful for discussing derived constructions, but most are not implemented as general REL operators:

- `Sequence(F, G)`: apply `F`, then apply `G` to its result.
- `Parallel(F, G)`: evaluate both against one snapshot; requires explicit rules for overlapping writes.
- `Repeat(F, N)`: apply a transformation a stated number of times; requires a counter and a limit policy.
- `Conditional(P, F, G)`: choose a transformation based on a predicate; predicates are not in the current AST.
- `Preserve(F, I)`: propose a result, check invariant `I`, and commit or reject; the friction prototype explores bounded acceptance above the current core.
- `Inverse(F)`: meaningful only when `F` is invertible over the stated domain.

A name for a composition does not make it a new core primitive. Each definition needs an expansion, preconditions, behavior on failure, and tests.

## 6. Worked domain examples and their status

### Graph traversal

`rel-core.js` models a finite undirected graph and local port selection. M0 uses the incoming edge and local ordering; M1 adds a rotor at each vertex. Goal recognition, history, and budget belong to the observer. The graph prototype is not the same runtime as the motion AST.

### Boolean behavior

`rel-logic-core.js` synthesizes truth tables from a supplied binary behavior table. NAND was supplied by the experimenter. Reaching all Boolean functions of two or three inputs in this finite search does not establish a general interpreter or unbounded memory.

### Two-counter machine adapter and compiler

The first U1 adapter stores `pc`, `c1`, and `c2` in a JavaScript object and selects instructions using JavaScript. A later compiler builds nested conditional ASTs from a finite instruction array. Its bounded tests agree with a separate direct interpreter, and the proof in `proofs/COUNTER_COMPILER_SIMULATION.md` establishes a one-step correspondence under the stated AST semantics. The implementation uses BigInt for exact finite counter values. Compilation, program storage, and the run observer are still host code, and BigInt is limited by available resources. This result is not a proof that the full REL project is Turing-complete.

The CM2 translation and its terminal-sentinel convention are proved in [proofs/CM2_REL_TRANSLATION.md](../proofs/CM2_REL_TRANSLATION.md). The theorem applies to the abstract counter-source semantics and composes with the AST compiler simulation. The compiler creates three nested selector expressions (`pc`, `c1`, `c2`) across the finite instruction table. For a table of `m` entries and active counter `pc = p`, the evaluator performs exactly `6(p+1)` outer selector operations under the runtime's operation counter, plus at most five operations for the selected instruction. This gives Θ(m) worst-case selector work per transition and O(m) AST construction/size; [the proof](../proofs/COUNTER_COMPILER_SIMULATION.md) derives the count. These source-level counts omit BigInt bit costs and other host costs. No measured comparison currently establishes an advantage over a direct interpreter.

### Dry friction and collision

The friction and collision prototypes state domain laws in JavaScript rather than compiling those laws into the generic motion executor. The friction experiment handles static friction, kinetic friction, stopping/restarting, and bounded step acceptance; the collision experiment handles a single 1D two-body impulse, including contact at the start of a step. Their tests are evidence for the checked cases, not a proof of physical correctness or evidence that these domain laws are built into REL.

## 7. What must be specified before calling this a language

A normative REL specification still needs:

1. A grammar for definitions, values, relations, function scope, and field access.
2. A value model: numbers, symbols, collections, identity, equality, and whether state can be unbounded.
3. An operational semantics for evaluation, sequencing, snapshot updates, errors, and termination.
4. Rules for conditions, alternatives, history, observation, and write conflicts—or an explicit decision to leave them outside the core.
5. A cost model that counts representation construction, execution, memory, output recovery, and verification.
6. A conformance suite with independent expected results and negative cases.

Until these are supplied, call the artifacts REL experiments or prototypes, and label notation as proposed where applicable.

## 8. Suggested reading order

1. This model overview.
2. [Model criteria and work plan](../REL_MODEL_PLAN.md).
3. [U1 two-counter experiment and proof obligations](../REL_PROJECT_HANDOFF/REL_U1_TWO_COUNTERS.md).
4. The relevant prototype, its test, and its result log together.

## 9. Open points for the next language iteration

- Should a transformation be a partial function on states, a relation that may have several outcomes, or both as separate constructions?
- Is simultaneity defined only within a rule set, or should atomicity also cover rejection and observer checks?
- Are function definitions pure expressions, state transformations, or both with distinct types?
- What is the smallest explicit condition mechanism needed to encode the two-counter instruction set without host-language dispatch?
- Which cost model is the project's primary comparison, and which costs must always be reported separately?
