# REL pilot comparison protocol

This protocol is fixed before the 15-case pilot results. Case-specific choices—exact input, reference, units, tolerances, and checksums—must be committed in a manifest before a case is run. If a necessary field is unknown, the case is not eligible yet.

Any protocol change requires a superseding decision before the affected case is run; do not retroactively rescore earlier results under a new method.

## Baseline and case identity

- Preserve the existing baseline files and hashes in `REL_PROJECT_HANDOFF/verification/SHA256SUMS.txt`; never overwrite that snapshot. Hash a new candidate core separately and identify it by git commit and checksum.
- Give each case a permanent case ID and family. Freeze its input, REL encoding, conventional reference, concise mathematical specification, expected outputs, invariants, units, and tolerances before execution.
- Use canonical input/output JSON: UTF-8 without a BOM, LF line endings, object keys sorted lexicographically, no insignificant whitespace, arrays in declared order, and explicit units. Encode exact integers as decimal strings when the host representation could round them. Encode measured real quantities as decimal strings with an explicit unit and a declared numeric interpretation.
- The same logical input must reach both implementations. Count and report every transformation needed to encode it for either implementation; do not hide input work in a harness.

## References and correctness

- Each case has a conventional implementation independent of the REL runtime, compiler, AST, and adapters, plus a concise mathematical specification. Record versions, source checksums, and how each expected output is obtained.
- Use exact comparison for integer, Boolean, symbolic, and finite-set outputs. For real quantities, record an absolute and/or relative tolerance per output, in the output's declared unit, before running REL. Never tune tolerances after a mismatch.
- List every invariant and its oracle. Examples include conservation laws, valid graph/constraint membership, normalization, or a declared bound; a test result does not establish an unstated invariant.
- If the reference and mathematical specification disagree before the pilot, repair or exclude the case before inspecting REL output. If they disagree afterward, report the case as unresolved; do not silently select the favorable reference.

## Representation accounting

Count UTF-8 bytes from committed artifacts with normalized LF endings. The **complete package** for a case includes the model description, core semantics required to execute it, project-specific compiler/runtime, shared and domain definitions, case program, canonical input, and input/output adapters. Report:

1. standalone complete-package bytes for each case;
2. amortized complete-package bytes, allocating the frozen shared core/runtime/compiler equally across the 15 cases, and family-shared definitions equally across the five cases in that family;
3. model-description bytes and each shared component separately, so allocation choices remain visible.

Use the analogous accounting for the conventional implementation. Exclude the installed operating system and general-purpose host interpreter binaries on both sides; record their versions. Include project-specific dependencies or generated artifacts required to run the model. Report verifier source/size separately from the model package, and include verification time in the full execution-cost report.

The compactness ratio is `conventional complete-package UTF-8 bytes / REL complete-package UTF-8 bytes`. Compute it both standalone and amortized; the preregistered 10× criterion in C-0009 applies to the **amortized** ratios, with a median of five cases at least 10 in every family. Publish all standalone and amortized values. A concise mathematical specification is a separate comparison and is not mixed into this ratio.

Also report source tokens using a named, versioned lexer for each source grammar; AST node counts and expanded primitive-operation counts; runtime operations under each implementation's declared counter; setup/compilation; input encoding; output recovery; wall-clock time; peak memory; and verification. Do not equate any one of these measures with another. If tokenizers or operation counters are not comparable, report both definitions and do not claim a direct ratio.

## Execution measurements

- Run on one recorded machine and operating-system image, with runtime/compiler versions, dependency lockfiles, git commits, and CPU details recorded. Do not compare timings from different environments as if controlled.
- For each case, use five fresh processes. Record cold setup/compilation separately in each. After ten warm-up executions, time 100 executions per process using a monotonic high-resolution clock; report the median and interquartile range across all timed executions and the five process medians.
- Record elapsed time in nanoseconds internally and report milliseconds (ms); report peak resident set size and runtime heap in bytes. Measure peak resident memory with a named OS high-water-mark tool over the same five fresh processes. Report language-runtime heap separately when available. If a metric cannot be measured, mark it unavailable with the reason; never report missing as zero.
- Count runtime operations on an instrumented run, separately from wall-clock timing, because instrumentation changes execution cost. Reset state and caches according to the same declared policy for every repetition.
- Report input preparation, output recovery, and independent verification time separately from model execution and setup. State exact measurement units and denominators.

## Required row in the results table

Every row contains: run date; case ID and family; input checksum and encoding size; REL and reference commit/checksum; mathematical specification; preregistered output tolerances and invariant outcomes; standalone and amortized package bytes; model-description bytes; source-token lexer/count; AST and primitive-operation counts; runtime-operation definitions/counts; setup/compile time; input-encoding time; execution time (median and IQR); peak memory; output-recovery time; verification time; seed if randomized; and status (`pass`, `fail`, or `inconclusive`) with a reason.

No case may be replaced after its output is observed. Publish failed and inconclusive rows in the same table as passes.
