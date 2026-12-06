#!/usr/bin/env python3
"""Select exploratory candidates from the versioned domain pool using an explicit seed.

This is a discovery sampler, not the confirmatory pilot selector. Its JSON output
records the pool checksum, Python version, seed, selection rationale, and reference
model so a selection can be reproduced and kept separate from later holdout tests.
"""

import argparse
import csv
import datetime
import hashlib
import json
import platform
import random
import shlex
import sys
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
POOL = ROOT / "data" / "discovery_pool.tsv"


def load_pool():
    raw = POOL.read_bytes()
    with POOL.open(encoding="utf-8", newline="") as handle:
        rows = list(csv.DictReader(handle, delimiter="\t"))
    required = {"id", "family", "candidate", "reference_model", "rationale", "known_core_gaps"}
    if not rows or set(rows[0]) != required:
        raise ValueError("discovery_pool.tsv has an unexpected or empty header")
    if any(not all(row[key].strip() for key in required) for row in rows):
        raise ValueError("every pool row must fill all required fields")
    ids = [row["id"] for row in rows]
    if len(ids) != len(set(ids)):
        raise ValueError("discovery pool IDs must be unique")
    return raw, sorted(rows, key=lambda row: row["id"])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--seed", type=int, required=True, help="explicit random seed")
    parser.add_argument("--count", type=int, required=True, help="number of candidates to sample")
    parser.add_argument("--output", required=True, help="path for the JSON selection record")
    args = parser.parse_args()

    raw, pool = load_pool()
    if args.count < 1 or args.count > len(pool):
        parser.error("--count must be between 1 and the number of pool rows (%d)" % len(pool))
    selected = random.Random(args.seed).sample(pool, args.count)
    output = Path(args.output)
    if not output.is_absolute():
        output = ROOT / output
    output_path = str(output.relative_to(ROOT)) if output.is_relative_to(ROOT) else str(output)
    command = shlex.join([
        sys.executable, str(Path(sys.argv[0]).resolve()), *sys.argv[1:],
    ])
    record = {
        "schema": "rel-discovery-selection/1",
        "selected_on": datetime.date.today().isoformat(),
        "seed": args.seed,
        "count": args.count,
        "pool_sha256": hashlib.sha256(raw).hexdigest(),
        "selector": {
            "algorithm": "random.Random.sample",
            "python_version": platform.python_version(),
            "python_executable": sys.executable,
            "command": command,
        },
        "output_path": output_path,
        "status": "exploratory; not pilot evidence",
        "selected": [
            {
                "id": row["id"],
                "family": row["family"],
                "candidate": row["candidate"],
                "selection_reason": row["rationale"],
                "reference_model": row["reference_model"],
                "known_core_gaps": row["known_core_gaps"],
                "promising_patterns": [],
            }
            for row in selected
        ],
        "holdout": "Any promising pattern requires a new case and a preregistered test before promotion.",
    }
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(record, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print("wrote %s (%d exploratory selections; seed %d)" % (output, args.count, args.seed))


if __name__ == "__main__":
    main()
