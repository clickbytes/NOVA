# U1: Two-Counter Machine Experiment and Proof Obligations

## Purpose

This note specifies what the current executable experiment establishes and what a Turing-completeness claim would still require. It does not claim that REL is Turing-complete.

## Target machine

Use a deterministic two-counter machine with a finite instruction set and unbounded natural-number counters. Instructions are:

- `INC(i, next)`: increment counter `i` and jump to `next`.
- `DECJZ(i, zero, nonzero)`: if counter `i` is zero, jump to `zero`; otherwise decrement it and jump to `nonzero`.
- `HALT`.

A configuration is `(pc, c1, c2)`. The program is a finite table of instructions; a run is the unique sequence of configurations induced by the transition relation.

## Prototype encoding

`rel-counter-machine.js` represents configuration fields as a JavaScript state record. Each machine instruction is interpreted by selecting a list of updates, then calling the generic `rel-motion-core.js` snapshot rewrite executor. The instruction table and branch selection live in the host-language adapter. Counters are JavaScript Numbers constrained to safe integers, so this implementation is finite and bounded by the host representation.

## Evidence available

`rel-counter-machine-test.js` checks transfer, zero branching, bounded nontermination, invalid instructions, and 100 bounded cases against an independent direct interpreter. These tests are evidence for agreement of two implementations on those cases only.

## What is not established

- The current executor does not itself express an unbounded natural number domain; the prototype uses bounded host integers.
- Program dispatch, conditional selection, and instruction decoding are performed by JavaScript outside the executor's generic rewrite semantics.
- No effective encoding of every two-counter program and input into core REL has been specified.
- No proof shows that one source-machine step corresponds to one or finitely many REL steps while preserving configurations and halting.
- No proof establishes the reverse simulation needed to characterize REL's computational power.

## Proof obligations for a future claim

1. Define the formal syntax and operational semantics of the relevant REL fragment.
2. Give an effective encoding of arbitrary finite machine programs and natural-number inputs.
3. Define a decoding relation from REL states to machine configurations.
4. Prove by induction on execution length that each machine transition is simulated by a finite REL execution and that halting/output are preserved.
5. Establish that required storage is unbounded in the abstract semantics, rather than silently relying on finite host integers.
6. If claiming computational equivalence, also show that every REL computation can be simulated by a standard machine model.

Until these obligations are met, describe U1 as an implementation experiment, not a proof of Turing completeness.
