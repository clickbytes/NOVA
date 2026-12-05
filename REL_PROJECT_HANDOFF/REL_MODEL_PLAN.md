# REL: Model Criteria, Semantics, and Work Plan

## Scope

This phase covers items 1–7 of the project plan. Item 8 (research into P vs NP) is out of scope. Potential relevance to P vs NP is research motivation, not a claimed result.

## Model criteria

1. The core describes state, relations, and transformations without domain-named primitives.
2. Each transformation has explicit inputs, reads, writes, and execution rules.
3. Execution distinguishes the source state, proposed result, and committed target state.
4. Each experiment has an independent oracle or checkable invariant and a stated test scope.
5. Report representation, execution, memory, output recovery, and verification costs where available.
6. Implementation correctness, finite test evidence, and a general proof are distinct levels of support.

## Existing prototype semantics (baseline)

- `rel-core.js`: finite undirected graphs. M0 selects a port using local ordering; M1 stores rotors. The observer separately tracks goal, history, budget, and M0 cycles.
- `rel_iterations.py`: graph and BDD experiments, including alternative contexts. This is a separate model, not the JavaScript runtime.
- `rel-abstraction-core.js`: greedy discovery of repeated token sequences; each replacement verifies identical expansion. Its cost is token slots, not bytes or time.
- `rel-constraints-core.js`: parser for a small finite-domain DSL; constraint propagation, optional relation composition, and search. A budget can terminate with LIMIT.
- `rel-logic-core.js` and `rel-arithmetic-core.js`: function synthesis from a NAND behavior table; NAND is supplied manually. Arithmetic uses external JavaScript loops and BigInt.
- `rel-motion-core.js`: evaluates binary ASTs against a snapshot. All rules in a phase read the snapshot and writes are merged into a new state. Duplicate/unknown fields and non-finite results are errors. There are no conditions, comparisons, or REL parser.
- `rel-forces-model.js`: domain-specific physics phases built over the motion executor. Euler and explicit midpoint methods support constant/linear forces; a large-step instability counterexample is known.

## Baseline and verification

The snapshot is identified by hashes in `verification/SHA256SUMS.txt`. Handoff logs record Node and Python test runs. Runs may be repeated independently; assertions that intentionally check an expected failure must not be interpreted as physical validation.

## Work sequence

1. Criteria and semantics: this document.
2. Baseline snapshot: hashes and existing logs.
3. 021b: conditional transformation acceptance, bounded step subdivision, dry friction, and HTML lab.
4. 022: 1D collision of two bodies.
5. Two-counter machine simulation experiment; implementation and formal argument are separate deliverables.
6. Frozen transfer benchmark with baselines and costs.
7. Synthesis of items 1–6. Item 8 is not performed.

## Experiment reports

Each iteration records its goal, assumptions, definitions, core changes, oracle, edge cases, costs, what works, what fails, gaps, strength of evidence, and artifacts. Do not describe a prototype as a formally complete language without semantics and proof.
