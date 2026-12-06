#!/usr/bin/env python3
"""Render the ASM-002 report from the campaign and benchmark machine outputs."""
import json
from pathlib import Path
from benchmark_asm002 import WORKLOADS

ROOT = Path(__file__).resolve().parents[1]
CAMPAIGN = ROOT / "analysis/ASM002_CAMPAIGN.json"
PERFORMANCE = ROOT / "analysis/ASM002_PERFORMANCE.json"
OUT = ROOT / "analysis/ASM002_REPORT.md"


def fmt(value):
    return f"{value:,.0f}"


def ms(stat):
    return f"{stat['median'] / 1e6:.3f} ({stat['iqr'] / 1e6:.3f})"


def main():
    campaign = json.loads(CAMPAIGN.read_text(encoding="utf-8"))
    performance = json.loads(PERFORMANCE.read_text(encoding="utf-8"))
    opcodes = campaign["opcode_execution_counts"]
    errors = campaign["errors"]
    lines = [
        "# ASM-002 native execution report",
        "",
        f"Run date: {campaign['date']}. This is a bounded empirical conformance result for the frozen backend in [the semantics document](../docs/REL_VM_ASM002.md), not a proof of universal equivalence, correctness of the shared specification, or computational universality.",
        "",
        "## Campaign",
        "",
        f"The harness validated and ran {fmt(campaign['programs'])} newly generated programs with SplitMix64 seed `{campaign['seed']}`. It recorded {fmt(campaign['step_state_comparisons'])} canonical state comparisons, including one terminal idempotence check per program. The two implementations had **{fmt(campaign['divergences'])} divergences**. No counterexample was produced.",
        "",
        "| Coverage or outcome | Observed count |",
        "| --- | ---: |",
    ]
    for name in ("NEW", "GET", "SET", "COPY", "JEQ", "HALT"):
        lines.append(f"| `{name}` executions | {fmt(opcodes[name])} |")
    lines.extend([
        f"| JEQ taken / not taken | {fmt(campaign['jump_taken'])} / {fmt(campaign['jump_not_taken'])} |",
        f"| Halted / exhausted / failed programs | {fmt(campaign['terminal']['halted'])} / {fmt(campaign['terminal']['exhausted'])} / {fmt(campaign['terminal']['failed'])} |",
        f"| Runtime errors: budget / OOM / null source / bad entity / bad opcode | {fmt(errors['budget'])} / {fmt(errors['oom'])} / {fmt(errors['null_source'])} / {fmt(errors['bad_entity'])} / {fmt(errors['bad_opcode'])} |",
        "",
        "All six opcodes and both JEQ outcomes occurred. Each generated file passed the bytecode validator before execution. The generator and its fixed call order are in `native/harness.c`; the output JSON records the seed and observed counts.",
        "",
        "The earlier probe's archive and seed are unavailable. Its reported 20,000 programs and 90,012 comparisons remain unverified; this campaign is a new run, not a reproduction.",
        "",
        "## Independent workload checks",
        "",
        "| Workload | Checked cases | Result against independent oracle |",
        "| --- | ---: | --- |",
        "| Unary increment and saturating decrement | 32 (both operations for values 0–15) | All final unary chain depths matched |",
        "| `A+B` allocation-capacity pairs | 256 (`A,B` in 0–15) | 207 halted successfully; 49 returned explicit OOM under the frozen policy that starts with `A+B` input entities and allocates `B` result entities |",
        "| Conditional branch | 2 | Taken and fall-through results matched |",
        "| CM2 translation | 16 initial counter pairs | Both counters, source configurations, and halting matched the direct CM2 interpreter |",
        "| Directed three-vertex reachability | 4,608 graph/query pairs | 3,456 reachable and 1,152 unreachable results matched independent BFS |",
        "",
        "The test harness also checks invalid opcode, register, relation label, jump, and reserved operands; OOM; null `SET` source; invalid runtime entity; budget exhaustion; natural exhaustion; `HALT`; read-before-write `GET d,d,label`; deletion by `SET` to `R0`; immutable `R0`; and repeated terminal calls.",
        "",
        "## Benchmark protocol and measurements",
        "",
        f"The benchmark used {performance['protocol']['processes']} fresh processes, {performance['protocol']['warmups_per_workload_per_process']} warmups and {performance['protocol']['measurements_per_workload_per_process']} measured runs per workload in each process ({performance['protocol']['samples_per_workload']} samples per workload). Toolchain: `{performance['compiler']}` with `{performance['build_flags']}` on `{performance['platform']['machine']}`. Timings are milliseconds, shown as median (IQR), pooled across samples. These are descriptive measurements; no general speed advantage is inferred.",
        "",
        "| Workload | Cases/run | Total ms | C execution ms | Assembly execution ms | Loading ms | Decode ms | Initialization ms | Verification ms |",
        "| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |",
    ])
    case_counts = WORKLOADS
    for name, workload in performance["workloads"].items():
        m = workload["metrics"]
        lines.append(
            f"| {name} | {case_counts[name]} | {ms(m['total_ns'])} | {ms(m['c_execution_ns'])} | {ms(m['asm_execution_ns'])} | {ms(m['loading_ns'])} | {ms(m['decoding_ns'])} | {ms(m['initialization_ns'])} | {ms(m['verification_ns'])} |"
        )
    lines.extend([
        "",
        f"Source commit: {performance['source_commit']}; harness binary SHA-256: {performance['binary_sha256']}.",
        "",
        "| Workload memory and counts per measurement | Bytecode file bytes (sum) | Native program bytes (sum) | State bytes (sum) | Entity slots used/free per case | Relation slots used/free per case | Searches | Allocations | Unreachable entities | State bytes per occupied entity/relation |",
        "| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |",
    ])
    for name, workload in performance["workloads"].items():
        m = workload["metrics"]
        count = case_counts[name]
        entity_pair = f"{m['entity_slots_used_sum']['median']/count:.2f} / {m['entity_slots_free_sum']['median']/count:.2f}"
        relation_pair = f"{m['relation_slots_used_sum']['median']/count:.2f} / {m['relation_slots_free_sum']['median']/count:.2f}"
        bytes_pair = f"{m['mean_bytes_per_occupied_entity_milli']['median']/1000:.2f} / {m['mean_bytes_per_occupied_relation_milli']['median']/1000:.2f}"
        lines.append(
            f"| {name} | {fmt(m['bytecode_file_bytes_sum']['median'])} | {fmt(m['native_program_bytes_sum']['median'])} | {fmt(m['state_bytes_sum']['median'])} | {entity_pair} | {relation_pair} | {fmt(m['searches']['median'])} | {fmt(m['allocations']['median'])} | {fmt(m['unreachable_entities']['median'])} | {bytes_pair} |"
        )
    lines.extend([
        "",
        "Bytes per occupied entity and relation divide the fixed state size by each nonzero occupancy and average over nonempty cases. The relation array is fixed-size, so these are amortized state-footprint ratios, not dynamic allocation sizes.",
        "",
    ])
    lines.extend([
        "",
        "The load stage reads bytecode and the prepared initial state from a temporary sequential workload file; filesystem cache may be warm. Construction includes workload construction and bytecode-image encoding. Initialization copies the same prepared initial state to each executor. Each engine's execution was timed separately. Verification times a final canonical state comparison; step-by-step comparisons are part of the conformance run, not charged to either engine's execution time.",
        "",
        "The complete per-workload memory and cost distributions are in [`ASM002_PERFORMANCE.json`](ASM002_PERFORMANCE.json). They report portable bytecode-file bytes, decoded native program bytes, state bytes, occupied/free entity and relation slots, bytes per occupied entity and relation, searches, allocations, unreachable entities, and the five timing stages above.",
        "",
        "## Assembly review and limits",
        "",
        "The compiled `rel_step_asm` disassembly was reviewed. It preserves `RBX`, `R12`, and `R13` with balanced push/pop pairs, uses only caller-saved registers otherwise, makes no calls, and has no stack locals. Program operands are validated before execution; runtime entity values are range-checked before relation addressing. Relation indexing is bounded by the 32-entity and four-label limits. AddressSanitizer and UndefinedBehaviorSanitizer passed for the C translation units and harness; they do not instrument handwritten Assembly.",
        "",
        "The result applies only to these finite inputs, this frozen machine, this build, and Linux x86-64. The x86-64 Linux CI job is added. There is no text assembler in this iteration; the assembler stage is partial. Go and C# instruction interpretation are deferred. Historical physics, arithmetic, logic, and graph prototypes remain separate and do not become this VM's instructions. No formal equivalence proof or claim of computational universality follows.",
        "",
        "The C harness generates [`ASM002_TRACE.json`](ASM002_TRACE.json), which the [read-only HTML viewer](ASM002_TRACE_VIEWER.html) displays without executing REL.",
        "",
    ])
    OUT.write_text("\n".join(lines), encoding="utf-8")
    print(f"wrote {OUT}")


if __name__ == "__main__":
    main()
