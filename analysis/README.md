# Analysis guide

How a reader reproduces each number. Every calculation the records or the manuscript quote has a row here: the claim, the script, its inputs, the command and what a run verifies. For a new or revised calculation, update its row in the same change.

## Rules for a calculation

- **Every random computation takes an explicit seed**, written in the script and in the iteration's method.
- **A table is written by its script and never typed.** A test regenerates it and compares it with the saved file; where a second implementation can check the result, it checks the newly generated table, not the saved one.
- **A figure that displays data is generated from the data**, not drawn.
- **An input records where it came from**: its source, its version or access date, and a checksum. Inputs that are not committed are listed in [`data/inputs.tsv`](../data/inputs.tsv).
- **A number is quoted with its denominator, its unit and its date.** A number with a time in it names what the time was.
- **Examples and self-tests are labelled as such**, and a missing input is named, not worked around.

## Guide

One table row per calculation, with these columns: the claim, the script, its inputs, the command, and what a run verifies.

The cross-domain programme is specified in [REL_RESEARCH_ROADMAP.md](REL_RESEARCH_ROADMAP.md); measurement and reporting rules are in [REL_COMPARISON_PROTOCOL.md](REL_COMPARISON_PROTOCOL.md).

The exploratory sampler is `analysis/select_discoveries.py`. It reads `data/discovery_pool.tsv`; each run requires an explicit seed and writes a JSON manifest with the pool SHA-256, Python version, selected candidates, reasons, and reference models. No discovery sample has been run or treated as pilot evidence. Record the exact seed, count, command, and output path for each run.

## ASM-002 native conformance and costs

The frozen finite machine is specified in [`docs/REL_VM_ASM002.md`](../docs/REL_VM_ASM002.md). `native/rel_vm.c` is the C17 reference step, `native/rel_vm.S` is the GNU System V AMD64 step, and `native/harness.c` validates bytecode, checks independent workload oracles, compares canonical states after every step, and generates the new SplitMix64 campaign. Run `make -C native check` for deterministic edge/workload checks and the 20,000-program campaign; run `make -C native sanitize` for the C AddressSanitizer and UndefinedBehaviorSanitizer pass. The latter do not instrument handwritten Assembly.

`analysis/benchmark_asm002.py` starts five fresh harness processes. Each performs 10 warmups and 100 measured repetitions per workload and writes `ASM002_PERFORMANCE.json` with medians and IQRs. The temporary sequential workload file makes bytecode loading, decoding, state initialization, C execution, Assembly execution, and final-state verification separate timings; the benchmark also records bytecode and native program memory, fixed state memory, slot occupancy, searches, allocations, unreachable entities, and memory ratios. Stepwise verification is measured by the conformance harness rather than included in either engine's execution time. `analysis/render_asm002_report.py` generates the human-readable report from the campaign and performance JSON. The trace viewer reads `ASM002_TRACE.json` and only displays it.

The earlier probe archive and seed are unavailable. Its reported 20,000 programs and 90,012 comparisons are unverified and are not inputs to this campaign.


## Simulations

A simulation lives in `simulations/<model>/` with a README that states the question it answers, its parameters, the command and the check. Report what the model shows and how sensitive that is to its parameters separately from empirical support: a simulation changes the status of no observation.
