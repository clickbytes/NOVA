# Step Simulation for the Compiled Two-Counter Fragment

## Status and scope

This is a proof for the AST compiler in `REL_PROJECT_HANDOFF/prototypes/rel-counter-compiler.js` under the semantics stated below. It is not a proof that the full REL project is Turing-complete. The compiler constructs a finite AST for each finite program. The concrete BigInt evaluator has finite resource limits.

## Source machine

A program is a finite nonempty array `P[0..n-1]`. Each instruction is one of:

- `INC(i, q)`, where `i` is `c1` or `c2` and `q` is a valid program index.
- `DECJZ(i, q0, q1)`, where `i` is `c1` or `c2` and both targets are valid indices.
- `HALT`.

A configuration is `(p, a, b)` with `0 <= p < n` and `a,b` in the natural numbers. `HALT` is terminal. Otherwise the transition function is:

- `INC(c1,q)`: `(p,a,b) -> (q,a+1,b)`.
- `INC(c2,q)`: `(p,a,b) -> (q,a,b+1)`.
- `DECJZ(c1,q0,q1)`: if `a=0`, `(p,a,b) -> (q0,a,b)`; otherwise `(q1,a-1,b)`.
- `DECJZ(c2,q0,q1)`: symmetric.

## Target expression semantics

Expressions evaluate against one immutable source snapshot. Literals evaluate to themselves, a field reference reads the matching source field, `equal(x,y)` returns the Boolean equality result, and `choose(c,x,y)` evaluates `c` first and evaluates only `x` when `c=true` or only `y` when `c=false`. Arithmetic is exact over mathematical naturals in this proof. The implementation uses JavaScript BigInt and rejects mixed Number/BigInt arithmetic.

A rule set has distinct target fields. Every right-hand side is evaluated against the same source snapshot, then all values are committed together. Thus an update to `pc` cannot affect the source read by an update to a counter in that same execution.

## Compiler construction

For each program counter `k`, define `At_k := equal(pc, k)`. Starting with identity expressions for `pc`, `c1`, and `c2`, the compiler wraps the current expressions for each `k` in descending order with `choose(At_k, Action_k, Current)`. `Action_k` contains the exact next pc and counter values prescribed by `P[k]`. `DECJZ` uses a nested `choose(equal(counter,0), zeroTarget, nonzeroTarget)` and a lazy choice between preserving the counter and decrementing it. `HALT` maps to the identity update.

## Lemma

For every valid program `P` and every valid nonhalting configuration `s=(p,a,b)`, one call to the compiled rule set returns exactly the source machine successor of `s`.

### Proof

Fix `s` and let its valid pc be `p`. For each `k != p`, `At_k` evaluates to false. For `k=p`, it evaluates to true. Since the compiler nests all selectors and the state has one pc value, exactly the action for instruction `P[p]` is selected, regardless of the nesting order. The selected action is checked by cases:

1. If `P[p]=INC(c1,q)`, the pc expression returns `q`, the c1 expression returns `a+1`, and c2 returns its snapshot value `b`.
2. If `P[p]=INC(c2,q)`, the pc expression returns `q`, c1 returns `a`, and c2 returns `b+1`.
3. If `P[p]=DECJZ(c1,q0,q1)`, the zero comparison selects `q0` and preserves `a` when `a=0`; otherwise it selects `q1` and returns `a-1`. c2 remains `b`.
4. If `P[p]=DECJZ(c2,q0,q1)`, the symmetric argument applies.
5. If `P[p]=HALT`, the configuration is terminal and the run observer stops before requesting a transition. The compiled identity action also leaves it unchanged if called.

All field expressions read the same source snapshot, so the resulting tuple is exactly the tuple in the corresponding source transition. Therefore the lemma holds. ∎

## Consequence for finite runs

By induction on the number of executed nonhalting steps, compiled AST execution and the source machine have identical configurations after every finite number of steps, as long as both start from the same valid configuration and integer operations are exact. A HALT observer reports the same terminal instruction. A step budget reports the same prefix and must remain distinct from HALT.

## Static cost of the nested selector compiler

Let the compiled program contain `m` instruction entries, and let a valid current program counter be `p`, where `0 ≤ p < m`. The compiler wraps each of the three output expressions (`pc`, `c1`, `c2`) once per table entry. Because entries are wrapped in descending order, evaluation tests `pc = 0`, then `pc = 1`, and so on through `pc = p`, where the selected branch is taken. Each test evaluates one `equal` operation and one outer `choose` operation. Therefore the three output expressions perform exactly `3(p+1)` selector equalities and `3(p+1)` outer choices: `6(p+1)` operations under the `operations` counter in `rel-motion-core-conditional.js` or `rel-motion-core-bigint.js`.

The selected instruction adds a constant amount under that same metric:

| Selected instruction | Additional counted operations |
| --- | ---: |
| `INC` | 1 (`add`) |
| `DECJZ`, zero branch | 4 (two `equal`, two inner `choose`) |
| `DECJZ`, nonzero branch | 5 (the zero-branch count plus one `add`) |
| `HALT`, if called directly | 0 |

Thus a nonhalting compiled transition has an exact dispatch cost of `6(p+1)` and total counted AST operations between `6(p+1)+1` and `6(p+1)+5`. The worst case over valid program counters is Θ(m) operations per compiled transition. Over a run of `T` executed transitions with counters `p_0, …, p_{T-1}`, selector work is exactly `6 Σ_t (p_t+1)`, hence at most `6mT` counted selector operations. The compiler constructs three length-`m` selector chains and a constant-sized action per table entry, so its AST size and construction time are O(m).

These are source-level operation counts, not wall-clock benchmark results. They exclude JavaScript object allocation/copy costs, parsing/encoding, output recovery, verification, and the bit cost of BigInt arithmetic. No measured comparison against a direct interpreter has yet been made.

The runtime-counter formulas are checked for five program-counter positions and five instruction/branch cases by `node REL_PROJECT_HANDOFF/prototypes/rel-counter-cost-test.js`. This checks instrumentation against the static count; it is not a timing benchmark.

## Limits

The proof is conditional on the expression semantics above and on compiler construction. The JavaScript implementation represents counters with BigInt, which is exact for executed finite values but constrained by physical memory and runtime. The proof does not establish that the generic REL core contains an abstract infinite natural-number domain, that arbitrary REL computations reduce to this fragment, or that the two-counter source model is universal. A separate source establishing universality of the exact source instruction set and a formal account of the core semantics would be required for a Turing-completeness theorem.
