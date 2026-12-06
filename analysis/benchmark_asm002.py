#!/usr/bin/env python3
"""Run the frozen ASM-002 workload benchmark in fresh processes and summarize raw samples."""
import argparse
import datetime as dt
import hashlib
import json
import platform
import statistics
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WORKLOADS = {
    "unary": 32,
    "addition": 256,
    "conditionals": 2,
    "cm2": 16,
    "graph_reachability": 4608,
}
MEASURES = [
    "total_ns", "construction_ns", "loading_ns", "decoding_ns", "initialization_ns",
    "c_execution_ns", "asm_execution_ns", "verification_ns", "bytecode_file_bytes_sum",
    "native_program_bytes_sum", "state_bytes_sum",
    "entity_slots_used_sum", "entity_slots_free_sum", "relation_slots_used_sum", "relation_slots_free_sum",
    "searches", "allocations", "unreachable_entities", "mean_bytes_per_occupied_entity_milli",
    "mean_bytes_per_occupied_relation_milli",
]


def quartiles(values):
    ordered = sorted(values)
    n = len(ordered)
    median = statistics.median(ordered)
    lower = statistics.median(ordered[: n // 2])
    upper = statistics.median(ordered[(n + 1) // 2 :])
    return {"median": median, "q1": lower, "q3": upper, "iqr": upper - lower}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--binary", type=Path, default=ROOT / "native/build/rel-harness")
    parser.add_argument("--processes", type=int, default=5)
    parser.add_argument("--warmups", type=int, default=10)
    parser.add_argument("--runs", type=int, default=100)
    parser.add_argument("--output", type=Path, default=ROOT / "analysis/ASM002_PERFORMANCE.json")
    args = parser.parse_args()
    if args.processes != 5 or args.warmups != 10 or args.runs != 100:
        parser.error("ASM-002 preregistration fixes 5 processes, 10 warmups and 100 measured runs")
    subprocess.run(["make", "-C", "native", "all"], cwd=ROOT, check=True)
    binary = args.binary if args.binary.is_absolute() else ROOT / args.binary
    binary_hash = hashlib.sha256(binary.read_bytes()).hexdigest()
    source_commit = subprocess.run(["git", "rev-parse", "HEAD"], cwd=ROOT, check=True, capture_output=True, text=True).stdout.strip()
    process_results = []
    with tempfile.TemporaryDirectory(prefix="asm002-bench-") as temp_dir:
        temp = Path(temp_dir)
        for index in range(args.processes):
            raw_path = temp / f"process-{index + 1}.json"
            subprocess.run(
                [str(binary), "--bench-raw", str(raw_path), "--warmups", str(args.warmups), "--runs", str(args.runs)],
                cwd=ROOT,
                check=True,
            )
            raw = json.loads(raw_path.read_text(encoding="utf-8"))
            if raw["warmups"] != args.warmups or raw["runs"] != args.runs:
                raise RuntimeError("benchmark executable returned unexpected run counts")
            for name, count in WORKLOADS.items():
                if len(raw["workloads"][name]) != args.runs:
                    raise RuntimeError(f"{name}: expected {args.runs} samples")
                if any(row["programs"] != count for row in raw["workloads"][name]):
                    raise RuntimeError(f"{name}: a measurement omitted workload cases")
            process_results.append(raw)
            print(f"finished fresh process {index + 1}/{args.processes}", flush=True)

    summary = {
        "format": "nova-rel-performance/1",
        "date": dt.date.today().isoformat(),
        "platform": {"system": platform.system(), "release": platform.release(), "machine": platform.machine(), "processor": platform.processor()},
        "compiler": subprocess.run(["cc", "--version"], cwd=ROOT, check=True, capture_output=True, text=True).stdout.splitlines()[0],
        "build_flags": "-O2 -std=c17 -Wall -Wextra -Werror",
        "source_commit": source_commit,
        "binary_sha256": binary_hash,
        "source_sha256": {
            path.relative_to(ROOT).as_posix(): hashlib.sha256(path.read_bytes()).hexdigest()
            for path in [ROOT / "native/rel_vm.h", ROOT / "native/rel_vm_offsets.h", ROOT / "native/rel_vm.c", ROOT / "native/rel_vm.S", ROOT / "native/harness.c", ROOT / "native/Makefile", ROOT / "analysis/benchmark_asm002.py"]
        },
        "protocol": {
            "processes": args.processes,
            "warmups_per_workload_per_process": args.warmups,
            "measurements_per_workload_per_process": args.runs,
            "samples_per_workload": args.processes * args.runs,
            "loading_ns": "read of each bytecode image and initial state from a temporary sequential workload file; filesystem cache may be warm",
            "decoding_ns": "validated file-byte decoding and native instruction allocation",
            "initialization_ns": "copy of the identical prepared initial state into C and Assembly states",
            "execution_ns": "C and Assembly execution timed independently on the same decoded program and initial state",
            "verification_ns": "canonical final-state comparison; step-by-step comparisons are measured separately in the conformance campaign",
            "construction_ns": "workload case construction and bytecode image encoding",
            "statistics": "median and IQR from all measured runs pooled across the five fresh processes",
        },
        "workloads": {},
        "raw_process_medians": [],
    }
    for wi, (name, count) in enumerate(WORKLOADS.items()):
        rows = [row for process in process_results for row in process["workloads"][name]]
        workload = {"cases_per_measurement": count, "measurements": len(rows), "metrics": {}}
        for measure in MEASURES:
            workload["metrics"][measure] = quartiles([row[measure] for row in rows])
        summary["workloads"][name] = workload
    for pindex, process in enumerate(process_results, start=1):
        entry = {"process": pindex, "workloads": {}}
        for name in WORKLOADS:
            entry["workloads"][name] = {
                metric: statistics.median(row[metric] for row in process["workloads"][name])
                for metric in MEASURES
            }
        summary["raw_process_medians"].append(entry)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(summary, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    print(f"wrote {args.output}")


if __name__ == "__main__":
    main()
