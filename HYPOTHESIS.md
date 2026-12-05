# REL (Relational Emergence Language): the hypothesis

**Version:** 0.1.0

**Status:** a research programme, not a confirmed theory. Unpublished and not peer reviewed.

This file holds the current formulation and nothing else: no number that a record holds, no history. A change to the statement below is a decision (`decisions/`) with `formulation: changed`; the version that introduced it shows it in [VERSIONS.md](VERSIONS.md). A new result that leaves the statement unchanged is recorded without that field.

## Statement

The candidate hypothesis is that one small, fixed REL core, with the same domain-independent semantics across a preregistered pilot, can represent and execute selected models from at least three domain families while preserving their specified outputs and declared invariants against independent references, without adding problem-specific core primitives during the pilot. The pilot is limited to five preregistered examples per family. It does not claim that every model is representable, that a shorter representation runs faster, that REL makes new physical predictions, or that REL resolves P versus NP.

Transfer, fidelity, and compactness are separate sub-hypotheses in [C-0004](claims/C-0004.md), [C-0005](claims/C-0005.md), and [C-0009](claims/C-0009.md). A result for one does not imply a result for another. The umbrella is [C-0003](claims/C-0003.md).

## What is assumed

These are assumptions, not findings:

- [C-0006](claims/C-0006.md): each independent reference specifies the intended behavior of its pilot case.
- [C-0007](claims/C-0007.md): each case encoding, unit, declared invariant, and tolerance captures the behavior being compared.
- [C-0008](claims/C-0008.md): the complete representation and execution costs can be attributed without silently omitting components.

## What would refute it

Written 2026-12-05, before any cross-domain pilot result. For the finite pilot scope, the umbrella is not supported if a required eligible case cannot be represented and executed under the frozen core without a problem-specific core primitive, or if any required output misses its preregistered tolerance or invariant. A case may not be replaced after its result is seen. Such a failure bears on transfer or fidelity; it does not by itself decide compactness. The compactness sub-hypothesis fails its stated criterion if the median amortized complete-package byte ratio is below 10 in any of the three families. Missing or incomparable costs are reported as inconclusive, not as a pass. Claim-specific end conditions are fixed in C-0003 through C-0009.

## What is meant by the words

- **Candidate core:** one versioned finite set of values, primitive operations, and execution rules, held fixed throughout the pilot. Domain laws may be definitions or data; a problem-specific operation added to the core during the pilot fails the transfer criterion. The number of core primitives will be reported; no separate numerical cap for “small” is asserted.
- **Faithful:** for every required pilot case, the REL output matches its independent reference under the preregistered per-output tolerance and passes every preregistered invariant.
- **Pilot:** five cases in each of three families, selected and frozen before any pilot result is inspected. The first two families are combinatorial/relational models and classical mechanics. The third is thermodynamics/statistical mechanics or quantum information; [T-0003](tasks/T-0003.md) records the author's choice and its costs.
- **Complete representation:** the model's core/runtime/compiler requirements, shared and domain definitions, case program, input encoding, and adapters needed to enter and recover the model. Report standalone totals and a declared amortization of shared components. Source description, compilation/setup, execution, memory, output recovery, and verification remain separate cost categories.
- **10× compactness signal:** for a case, conventional-reference complete-package UTF-8 bytes divided by REL complete-package UTF-8 bytes. The median of the five amortized ratios must be at least 10 in each family; standalone ratios are also reported. Token counts and AST/primitive counts are additional separate measures. A concise mathematical specification is reported separately from the conventional implementation; it is not substituted into this ratio.

## What remains

The queue of the programme: the open questions in the order they should be taken, each with the first step that would decide it. The full list is generated in [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md); this section holds only the order and the reason for it.

1. [Q-0009](questions/Q-0009.md): inventory which current prototypes share a complete, domain-independent operational core and which rely on separate host behavior. Do this before freezing a pilot baseline so that the comparison does not call unlike executors one language.
2. [Q-0010](questions/Q-0010.md), the 15-case pilot: take it after Q-0009 and T-0003 are resolved. First freeze a case manifest containing each input, reference implementation and mathematical specification, units, invariants, tolerances, and checksums; then preregister the prediction before running any case.
3. Keep exploratory domain discovery separate. Log the pool version, seed, selected cases, selection reasons, references, and promising patterns. A discovery can enter the confirmatory programme only through a preregistered holdout.
4. Expand mechanics or quantum-information modeling only after the current core boundary is explicit. Check conservation, numerical stability, and multiple-body behavior for mechanics. For quantum information, begin with a small standard prediction such as spin measurement or Bell correlations; do not infer a particular interpretation of quantum mechanics. New physical predictions and P versus NP remain outside this programme.
