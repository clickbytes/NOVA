# REL coherence review

## Research question

Can a rule defined for one problem be reused in another with the same execution semantics? The force compiler already provides an example of a domain law compiled into arithmetic expressions and evaluated against a snapshot. The current dry-friction and collision modules compute their transitions directly in JavaScript. Their trajectories alone cannot establish transfer of the executor. The language guide currently describes both as layers above that executor and calls its velocity-first position update explicit Euler. The example uses the semi-implicit Euler ordering. [Language guide](../docs/REL_LANGUAGE_MODEL.md)

## Reproduced counterexamples

| Experiment | Input | Expected | Observed |
| --- | --- | --- | --- |
| Dry friction, balanced forces | Initial position 0, speed 2, mass 1, applied force 1, normal force 1, both coefficients 1, duration 3 | Position 6 at unchanged speed | Position 0 at speed 2 |
| Elastic contact | Centers 0 and 1, radii 0.5, equal unit masses, velocities 1 and 0, restitution 1 | Impact at time zero with exchanged velocities | INITIAL_OVERLAP_APPROACHING |
| Counter increment | Start at 9007199254740991, execute two increments | 9007199254740993 under natural-number semantics | 9007199254740992 |

The first case took the zero-acceleration return that advanced only time. The second treated touching contact and penetration alike. The third passed input validation and lost precision during execution. These were individual calls to dryStep, advance and run. The review did not rerun the full suites at that time. The dry-friction and collision defects have since been fixed; the historical counterexample remains a known limitation of the Number-based counter adapter, while the BigInt fork has a separate exact-arithmetic test.

## Evidence and decision

The transfer driver selects a different module for each domain. In the reviewed version, its graph case counted BFS checks without comparing the BFS verdict, and its Boolean case evaluated AND only on the input (1,1). A constant-true implementation would have passed that output check. Both benchmark oracles have since been strengthened: graph reachability is compared with BFS, and AND is checked on all four input vectors. This remains a small smoke benchmark, not an end-to-end complexity comparison. The generated brief still has no adopted hypothesis; the author decision remains open. [Benchmark](../REL_PROJECT_HANDOFF/prototypes/rel-transfer-benchmark.js) · [Brief](../build/BRIEF.md)

## Proposed next iteration

The original next-iteration proposal was to encode velocity exchange and a register swap over one frozen executor. The snapshot swap test was subsequently added and passed. That is narrow evidence for simultaneous snapshot writes only; it does not demonstrate that the friction or collision laws are implemented by the same executor. A second question should isolate condition selection with both zero and positive counter values, and the input representation, expansion, host decisions, and costs should be recorded. General computability and asymptotic complexity require separate arguments.

## Programme-level coherence assessment (2026-12-05)

### Direction

The defensible direction is to treat REL as a research programme about a precisely specified, domain-independent state-rewrite language, and to test its semantics, expressive power, and costs in that order. The current record supports a compiler-to-source-machine simulation lemma for a finite instruction table under stated AST semantics. It does not support a claim that REL solves any hard problem more efficiently, nor a claim about P versus NP. Keep P versus NP as motivation only until a concrete problem encoding, correctness theorem, and end-to-end complexity analysis exist.

### Findings that affect the research plan

1. **The two-counter result is a high-priority expressiveness boundary.** Dudenhefner's paper defines CM2 with increment-and-advance and zero-test/decrement with a configurable nonzero jump, and reports its halting problem undecidable. The relevant sections also distinguish a weaker Minsky “program-machine” variant whose halting problem is decidable; conflating these variants would invalidate the argument. The translation is proved in [CM2_REL_TRANSLATION.md](../proofs/CM2_REL_TRANSLATION.md): append a HALT sentinel at index `n`, map `inc` at `k` to `INC(counter,k+1)`, and map `dec_c q` at `k` to `DECJZ(counter,k+1,min(q,n))`. The proof establishes abstract source-step and halting correspondence and composes with the compiler simulation lemma. See [S-0001](../sources/S-0001.md), [C-0001](../claims/C-0001.md), [C-0002](../claims/C-0002.md), and [Q-0008](../questions/Q-0008.md).
2. **Computational universality is not a complexity advantage.** If the mapping is proved for an abstract unbounded semantics, it implies the model can express arbitrary computations (subject to the cited theorem's exact conventions). It does not imply efficient execution. A static count in [COUNTER_COMPILER_SIMULATION.md](../proofs/COUNTER_COMPILER_SIMULATION.md) shows exactly `6(p+1)` outer selector operations for a step at program counter `p`, plus at most five selected-instruction operations; worst-case dispatch is Θ(m) for an `m`-entry table. The AST construction/size is O(m). The count matches the current runtime counters in 25 cases across five program-counter positions and five instruction/branch cases. A wall-clock comparison with a direct interpreter is still needed. BigInt removes fixed-width arithmetic overflow for finite runs but does not provide physically unbounded storage or time.
3. **The repository does not yet have one integrated language implementation.** Graph navigation, constraint solving, Boolean synthesis, motion updates, mechanics, and counter compilation are distinct prototypes with different host-language control flow and value models. The language guide correctly labels them as separate artifacts. Do not treat successful domain demonstrations as evidence that they all execute in one common REL semantics.
4. **The experimental evidence is uneven, with the identified mechanics defects now repaired.** Dry friction advances position at zero acceleration, handles stopping and possible restart under constant force, reports the corrected accepted-substep count, and rolls a failed adaptive interval back atomically. `node REL_PROJECT_HANDOFF/prototypes/rel-friction-test.js` passes 337 assertions, including a 105-case grid across velocity, force, and duration checked against an analytic reference. Collision impulses now apply at touching contact when bodies approach, while true overlap and invalid radii are rejected; `node REL_PROJECT_HANDOFF/prototypes/rel-collision-test.js` passes 21 assertions. `node REL_PROJECT_HANDOFF/prototypes/rel-transfer-benchmark.js` passes all five fixtures; the Boolean case checks all four AND inputs, and the positive graph case matches BFS. These tests improve confidence in the individual prototypes but still do not show that they share a single executor semantics. They are regression checks run after the defects were found and fixed, not a preregistered research iteration.
5. **The research hypothesis remains an author decision.** The generated brief correctly shows no adopted hypothesis and no research claim derived from the prototype programme. The first formulation and first iteration selection remain open in Q-0001/T-0001. Continue with author-approved scope while keeping technical questions such as Q-0008 in the data lane.

### Recommended order

1. Specify the boundary of the language core: syntax, values, relations, conditional evaluation, simultaneous writes, sequencing, errors, and halting. Keep host adapters visibly outside the core.
2. Select the next iteration as the author: either measure compiled CM2 costs against a direct interpreter or encode a second domain law in the shared AST to test semantic reuse. Write the prediction before running the selected experiment.
3. If cost comparison is selected, use fixed program/input encodings and an independent direct interpreter. Report description size, compilation time and memory, per-step work, total runtime, state memory, output decoding, and verification cost separately.
4. If semantic reuse is selected, state explicitly whether the friction/collision laws should be ported to the AST; the current prototypes are domain JavaScript and do not yet test that transfer.
5. Only after these steps, choose a narrow complexity question. A P-versus-NP investigation must name the NP-complete problem, the input encoding, the correctness-preserving reduction, the computational model, and a polynomial end-to-end cost bound. The present project has none of those yet.

## Completion audit for work-plan items 1–7

| Item | Status | Evidence and remaining gap |
| --- | --- | --- |
| 1. Criteria and semantics | Partial | Criteria are recorded in `REL_MODEL_PLAN.md`; `docs/REL_LANGUAGE_MODEL.md` describes current AST behavior, proposed syntax, examples, and boundaries. A normative grammar, complete value model, and one integrated core are still missing. |
| 2. Baseline snapshot | Complete for the copied source snapshot | `sha256sum -c REL_PROJECT_HANDOFF/verification/SHA256SUMS.txt` from the repository root verified all 29 listed files. Subsequent fixes are in separate tracked working copies/files and do not overwrite those manifested baseline artifacts. |
| 3. 021b dry friction | Prototype and identified regressions repaired; not core transfer | `rel-friction-test.js` passes 337 assertions, including 105 parameter cases against an analytic reference. The domain transition remains handwritten JavaScript rather than an AST program. |
| 4. 022 collision | Prototype and touching-contact defect repaired; narrow scope | `rel-collision-test.js` passes 21 assertions. It covers a single 1D two-body impulse, not extended bodies, repeated contacts, or general mechanics. |
| 5. Two-counter simulation | Abstract fragment established; project-wide language claim remains open | The compiler step lemma and CM2 translation are written proofs. Current checks pass: 9,360 generated bounded executions plus two invalid-program cases; five BigInt assertions across the safe-integer boundary; 25 static-cost counter cases. This establishes simulation for the stated conditional AST fragment, not a universal theorem for every REL prototype or an unbounded physical implementation. |
| 6. Frozen transfer benchmark | Partial | Five deterministic smoke fixtures now compare selected outputs with oracles. It does not yet freeze and compare a representative workload across a common runtime and direct baselines, or report end-to-end encoding, memory, output, and verification costs. |
| 7. Synthesis of items 1–6 | Review completed; research hypothesis not adopted | This coherence review synthesizes current evidence and limitations. `Q-0001` and `T-0001` remain assigned to the author; no P-versus-NP result is claimed. |

Item 8, research into P versus NP, remains outside this phase as specified by the work plan.

### Overall assessment

The methodological direction is coherent if the target is a formal language and computational model with transparent semantics and costs. The direction becomes incoherent if “universality,” “general problem solving,” or a successful finite prototype is presented as evidence that P = NP. The next best discriminator is the exact CM2 translation and its cost, not a larger collection of unrelated demonstrations.
