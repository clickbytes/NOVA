# REL research roadmap

This roadmap operationalizes the initial candidate hypothesis adopted by [D-0002](../decisions/D-0002.md). It treats REL first as a candidate language for modeling specified systems. It does not claim a new physical theory or a solution to P versus NP.

## Hypothesis structure

- The bounded umbrella statement is [C-0003](../claims/C-0003.md).
- Transfer through one frozen core is [C-0004](../claims/C-0004.md).
- Output and invariant fidelity is [C-0005](../claims/C-0005.md).
- The 10× compactness criterion is [C-0009](../claims/C-0009.md).
- Assumptions about reference independence, case definitions, and cost attribution are [C-0006](../claims/C-0006.md)–[C-0008](../claims/C-0008.md).

Compactness is a representation-size result. A byte reduction is not a runtime speedup, and none of these claims implies physical truth.

## Order of work

The next iteration is redirected by [D-0004](../decisions/D-0004.md) to the bounded ASM-002 conformance experiment in [Q-0011](../questions/Q-0011.md). This work precedes the cross-domain pilot and does not answer [Q-0009](../questions/Q-0009.md) or [Q-0010](../questions/Q-0010.md). Existing prototype work remains historical or reference material.

### ASM-002 architecture stages

| # | Stage | Status in this iteration |
| ---: | --- | --- |
| 1 | Preserve prompt prototypes and their counterexamples as historical artifacts | Existing artifacts retained; no old claim status changed |
| 2 | Freeze the six instruction signatures, state limits, errors, and termination | Specified in [the backend semantics](../docs/REL_VM_ASM002.md) |
| 3 | Define portable bytecode and reserved fields | Specified as a 20-byte header and 16-byte instructions |
| 4 | Decode and validate the complete bytecode before execution | C decoder rejects malformed headers, invalid opcodes/operands, jumps, and reserved fields before execution |
| 5 | Implement an independent C17 reference step | Implemented; the C harness passed AddressSanitizer and UndefinedBehaviorSanitizer |
| 6 | Implement GNU Intel-syntax System V AMD64 step | Implemented; disassembly review found preserved callee-saved registers, bounded addressing, balanced stack use, and no C calls |
| 7 | Compare canonical states after each step | Passed 300,874 campaign comparisons with zero divergences |
| 8 | Check edge cases and independent workload oracles | Passed: 256 capacity pairs, unary/conditional cases, 16 CM2 counter pairs, and all 4,608 graph queries |
| 9 | Run a new 20,000-program SplitMix64 campaign | Completed with seed `20261206`; all opcodes and both JEQ outcomes occurred |
| 10 | Measure memory, instruction costs, and workload timings | Completed with five fresh processes, ten warmups and 100 samples per workload per process; see the report and JSON |
| 11 | Run C sanitizers, review handwritten Assembly, and add Linux x86-64 CI | Local C sanitizer runs and manual Assembly review passed; Linux x86-64 CI job added |
| 12 | Publish semantics, results, and read-only trace view; report deferred frontends | Semantics, report, campaign JSON and view are present; text assembler is partial, Go and C# are deferred |

After ASM-002, resume the following roadmap only if its recorded decision warrants it:

1. **Specify the current boundary.** Take [Q-0009](../questions/Q-0009.md) first. Inventory the operations and value semantics actually shared by current prototypes, separate them from adapters and independent host implementations, and record missing constructs before proposing any new primitive.
2. **Freeze the baseline and comparison.** Preserve the existing source snapshot in `REL_PROJECT_HANDOFF/verification/SHA256SUMS.txt`. Hash the exact candidate core and each case input/reference used later. Use [the comparison protocol](REL_COMPARISON_PROTOCOL.md); do not change encodings, reference versions, tolerances, or cost categories after observing a result.
3. **Run the confirmatory pilot.** [Q-0010](../questions/Q-0010.md) covers five examples in each of three families: combinatorial/relational models, classical mechanics, and thermodynamics/statistical mechanics as the selected third family (D-0003). Freeze all 15 cases, including hard-to-compress examples, before execution. Publish every case and ratio, including failures.
4. **Keep discovery separate.** Candidate domains and case patterns live in `data/discovery_pool.tsv`. `analysis/select_discoveries.py` requires an explicit seed and writes a selection manifest with the pool checksum, selection reasons, and reference model. Exploratory selections do not replace pilot cases. Promote a pattern only after a new, preregistered holdout test.
5. **Expand from evidence.** For mechanics, test conservation, numerical stability, and multiple-body behavior. If quantum information is selected or explored, start with a small standard prediction such as spin measurement or Bell correlations. Quantum modeling does not imply that REL reproduces a particular interpretation of quantum mechanics. Identify missing constructs before considering new core primitives.

## Pilot acceptance

A case counts as faithful only if it matches an independent reference under its declared per-output tolerance and passes every preregistered invariant. The compactness signal requires a median amortized complete-package byte ratio of at least 10 in each of the three families, with five examples per family. Report weaker or mixed results without forcing a pass/fail narrative. All source tokens, AST/primitive counts, runtime operations, wall time, memory, setup, input encoding, output recovery, and verification remain separate measurements.

## Limits

The initial programme is about representing and executing selected known models. New physical predictions and P versus NP are out of scope until the core semantics, fidelity, and full cost accounting are established. The earlier prototype handoff in `REL_PROJECT_HANDOFF/REL_MODEL_PLAN.md` remains historical context for the existing experiments; this roadmap governs the next cross-domain research phase.
