# Translating CM2 into the REL Counter Source Format

## Claim and scope

This proof shows that the counter-source instruction format used by the REL compiler can represent every machine defined as CM2 by Dudenhefner (2022). It is a statement about the abstract source semantics over natural-number counters. It does not claim that a finite JavaScript process can execute an infinite run or store arbitrarily large counters.

The source conventions are Dudenhefner (2022), Definition 2 (LIPIcs article pp. 16:3–16:4): a CM2 machine is a finite list of `inc_c` and `dec_c q` instructions, the program counter and counters are natural numbers, and a configuration whose program counter is outside the list halts. On `dec_c q`, a zero counter advances to the next instruction; a positive counter is decremented and control jumps to `q`.

The REL counter source format is a finite nonempty list using:

- `INC(c, q)`: increment counter `c` and set the program counter to valid index `q`.
- `DECJZ(c, q0, q1)`: if counter `c` is zero, set the program counter to `q0` and preserve the counter; otherwise decrement it and set the program counter to `q1`.
- `HALT`: terminal instruction.

All REL targets must be valid indices into the list.

## Translation

Let a CM2 program `M` have length `n`. Construct a REL source program `T(M)` of length `n + 1`; index `n` contains `HALT`. For each CM2 instruction at index `k < n`, define:

```text
inc_c       ↦ INC(c, k + 1)
dec_c q     ↦ DECJZ(c, k + 1, min(q, n))
```

Here `min(q, n)` is the terminal sentinel for any CM2 jump target outside the original program. The zero branch `k+1` is at most `n`; at the final CM2 instruction it reaches the appended halt. If `n = 0`, `T(M)` is the one-instruction program `[HALT]`.

Translate a CM2 configuration `(p, (a,b))` as:

```text
h(p, (a,b)) = (min(p,n), a, b)
```

The counters are unchanged. The translation is total and effective: it scans a finite instruction list, emits one corresponding instruction per list element plus one sentinel, and computes each target by a natural-number comparison with `n`.

## One-step correspondence

For every CM2 configuration `s` that is nonhalting, its program counter satisfies `p < n`. Let `h(s) = (p,(a,b))` (since `min(p,n)=p` in this case). We prove that the REL source successor of `h(s)` is `h` applied to the CM2 successor, by cases on the current CM2 instruction.

1. If the instruction is `inc_c` at `p`, the CM2 successor has counter `c` incremented and program counter `p+1`. The translated `INC(c,p+1)` performs exactly that update. Since `p+1 ≤ n`, the target is valid, and it is exactly `min(p+1,n)`.
2. If the instruction is `dec_c q` and counter `c` is zero, the CM2 successor preserves both counters and advances to `p+1`. The translated `DECJZ(c,p+1,min(q,n))` takes its zero branch, preserving the counter and advancing to the same `min(p+1,n)`.
3. If the instruction is `dec_c q` and counter `c` is positive, the CM2 successor decrements `c` and jumps to `q`. The translated instruction takes its nonzero branch, decrements `c`, and jumps to `min(q,n)`, which is exactly the program counter in `h` of the CM2 successor.

The other counter is preserved in each case. Thus, writing `→M` for a CM2 step and `→T(M)` for a REL source step:

```text
s →M s'  implies  h(s) →T(M) h(s').
```

Conversely, every transition from a translated state with `p < n` is selected by one of the corresponding translated instructions and maps back to the unique CM2 successor. The translation introduces no extra transition on nonhalting states.

## Halting and finite runs

A CM2 configuration halts exactly when `p ≥ n`. Its image under `h` has program counter `n`, where `T(M)` contains `HALT`. A CM2 configuration with `p < n` maps to a non-HALT instruction, and the cases above show that its next state corresponds exactly. Therefore:

```text
s halts in M  iff  h(s) halts in T(M).
```

Induction on run length gives exact configuration correspondence at each mapped step. Finite runs reach halt in one model exactly when their translated runs do; infinite runs correspond step for step and do not reach the sentinel. This also covers a CM2 `dec_c q` whose target is beyond the original list, because both machines then enter their halting configuration.

## Composition with the REL AST compiler

The proof in [COUNTER_COMPILER_SIMULATION.md](COUNTER_COMPILER_SIMULATION.md) establishes that for every valid nonhalting configuration of a valid REL counter-source program, one compiled AST execution returns exactly its source successor; the HALT instruction is terminal and maps to the identity update. Applying that result to `T(M)` composes the CM2-to-source translation with the source-to-AST compiler. The AST evaluator must use the stated snapshot semantics, lazy `choose`, and exact natural-number arithmetic. The BigInt prototype supplies exact arithmetic for each finite executed value, subject to finite machine resources.

The convenience `run` function in `rel-counter-compiler.js` initializes `pc` to zero. The compiled transition rules themselves accept any valid `pc` in the state record, so arbitrary CM2 configurations can be represented and stepped by `compile` plus the executor; this proof does not claim that the current `run` wrapper exposes a custom initial program counter.

## Consequence and limits

The abstract REL counter-source/compiled-AST fragment simulates the CM2 instruction set of Dudenhefner (2022), whose paper states that CM2 is universal and proves its halting problem undecidable (Theorem 6). This establishes expressiveness of the abstract fragment, not a way to decide halting. It yields no runtime improvement, polynomial-time guarantee, or result about P versus NP. The concrete implementation has finite memory, finite runtime, finite program representation, and a bounded run helper; physical JavaScript execution is not an implementation of infinite resources.
