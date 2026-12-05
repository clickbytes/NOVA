# REL coherence review

## Research question

Can a rule defined for one problem be reused in another with the same execution semantics? The force compiler already provides an example of a domain law compiled into arithmetic expressions and evaluated against a snapshot. The current dry-friction and collision modules compute their transitions directly in JavaScript. Their trajectories alone cannot establish transfer of the executor. The language guide currently describes both as layers above that executor and calls its velocity-first position update explicit Euler. The example uses the semi-implicit Euler ordering. [Language guide](../docs/REL_LANGUAGE_MODEL.md)

## Reproduced counterexamples

| Experiment | Input | Expected | Observed |
| --- | --- | --- | --- |
| Dry friction, balanced forces | Initial position 0, speed 2, mass 1, applied force 1, normal force 1, both coefficients 1, duration 3 | Position 6 at unchanged speed | Position 0 at speed 2 |
| Elastic contact | Centers 0 and 1, radii 0.5, equal unit masses, velocities 1 and 0, restitution 1 | Impact at time zero with exchanged velocities | INITIAL_OVERLAP_APPROACHING |
| Counter increment | Start at 9007199254740991, execute two increments | 9007199254740993 under natural-number semantics | 9007199254740992 |

The first case takes the zero-acceleration return that advances only time. The second takes the same branch for contact and penetration. The third passes input validation and loses precision during execution. These are individual calls to dryStep, advance and run. The review did not rerun the full suites.

## Evidence and decision

The transfer driver selects a different module for each domain. Its graph case counts BFS checks without comparing the BFS verdict, and its Boolean case evaluates AND only on the input (1,1). A constant-true implementation would pass that output check. The generated brief still lists no research claims or iterations, and the hypothesis file still awaits the author's formulation. [Benchmark](../REL_PROJECT_HANDOFF/prototypes/rel-transfer-benchmark.js) · [Brief](../build/BRIEF.md)

## Proposed next iteration

Record a prediction before implementation. Encode velocity exchange for equal masses at contact and a swap of two register values as simultaneous assignments over the same frozen executor. At x and y values 1 and 0, both assignments must read the old values and return 0 and 1, including when their order is reversed. Keep contact detection explicit as an external precondition. This tests reuse of snapshot writes only. A second question can then isolate selection between rules by testing the counter zero branch with both zero and positive input. Record the input representation, expanded rules, host decisions and measured cost for each case. General computability and asymptotic complexity require separate arguments.

## Programme-level coherence assessment (2026-12-05)

### Direction

The defensible direction is to treat REL as a research programme about a precisely specified, domain-independent state-rewrite language, and to test its semantics, expressive power, and costs in that order. The current record supports a compiler-to-source-machine simulation lemma for a finite instruction table under stated AST semantics. It does not support a claim that REL solves any hard problem more efficiently, nor a claim about P versus NP. Keep P versus NP as motivation only until a concrete problem encoding, correctness theorem, and end-to-end complexity analysis exist.

### Findings that affect the research plan

1. **The two-counter result is a high-priority expressiveness boundary.** Dudenhefner (2022) defines CM2 with increment-and-advance and zero-test/decrement with a configurable nonzero jump, and reports its halting problem undecidable. The full paper also distinguishes a weaker Minsky “program-machine” variant whose halting problem is decidable; conflating these variants would invalidate the argument. The translation is now proved in [CM2_REL_TRANSLATION.md](../proofs/CM2_REL_TRANSLATION.md): append a HALT sentinel at index `n`, map `inc` at `k` to `INC(counter,k+1)`, and map `dec_c q` at `k` to `DECJZ(counter,k+1,min(q,n))`. The proof establishes abstract source-step and halting correspondence and composes with the compiler simulation lemma. See [S-0001](../sources/S-0001.md), [C-0001](../claims/C-0001.md), [C-0002](../claims/C-0002.md), and [Q-0008](../questions/Q-0008.md).
2. **Computational universality is not a complexity advantage.** If the mapping is proved for an abstract unbounded semantics, it implies the model can express arbitrary computations (subject to the cited theorem's exact conventions). It does not imply efficient execution. The current compiler nests instruction selectors, so a compiled step may inspect a number of selectors proportional to program length; this cost and AST size must be measured and compared with a direct interpreter. BigInt removes fixed-width arithmetic overflow for finite runs but does not provide physically unbounded storage or time.
3. **The repository does not yet have one integrated language implementation.** Graph navigation, constraint solving, Boolean synthesis, motion updates, mechanics, and counter compilation are distinct prototypes with different host-language control flow and value models. The language guide correctly labels them as separate artifacts. Do not treat successful domain demonstrations as evidence that they all execute in one common REL semantics.
4. **The experimental evidence is uneven.** The compiler has a written conditional simulation argument and bounded differential tests. The transfer benchmark still has a weak Boolean oracle (one AND input) and does not compare the graph verdict with BFS. The friction and collision edge cases in this review remain counterexamples requiring repair before those modules can support transfer claims.
5. **The research hypothesis remains an author decision.** The generated brief correctly shows no adopted hypothesis and no research claim derived from the prototype programme. The first formulation and first iteration selection remain open in Q-0001/T-0001. Continue with author-approved scope while keeping technical questions such as Q-0008 in the data lane.

### Recommended order

1. Specify the boundary of the language core: syntax, values, relations, conditional evaluation, simultaneous writes, sequencing, errors, and halting. Keep host adapters visibly outside the core.
2. Repair the identified mechanics edge cases and strengthen transfer oracles before using the examples as evidence of reusable semantics.
3. Rebuild the benchmark around fixed input encodings and independent baselines. Report program description size, compilation time and memory, per-step work, total runtime, state memory, output decoding, and verification cost separately. Compare the nested-selector compiler against a direct CM2 interpreter as a first cost experiment.
4. Document the resource and API boundary: abstract unbounded naturals versus finite BigInt execution, budgeted versus unbounded runs, and the `run` wrapper's fixed initial program counter.
5. Only after these steps, choose a narrow complexity question. A P-versus-NP investigation must name the NP-complete problem, the input encoding, the correctness-preserving reduction, the computational model, and a polynomial end-to-end cost bound. The present project has none of those yet.

### Overall assessment

The methodological direction is coherent if the target is a formal language and computational model with transparent semantics and costs. The direction becomes incoherent if “universality,” “general problem solving,” or a successful finite prototype is presented as evidence that P = NP. The next best discriminator is the exact CM2 translation and its cost, not a larger collection of unrelated demonstrations.
