"""Inspect a complete lesson 28 workload from the kit with your own kernel."""
import argparse
import json
from pathlib import Path

import rules


def replay(workload, quantum, frames):
    q, size, limit, programs = workload
    q, size = quantum or q, frames or size
    if not 1 <= limit <= 80:
        raise SystemExit("Choose a budget from 1 to 80.")
    registers = [[0, 0] for _ in programs]
    print(f"Quantum {q}   Frames {size}   Limit {limit}")
    print("Tick  Instruction       After tick   Ready       Pipe        States")
    for budget in range(1, limit + 1):
        current = rules.simulate(q, size, budget, programs)
        states, regs, ready, _, _, trace, events, tables, _, files, _, pipe = current
        if len(trace) != budget:
            raise SystemExit(f"Expected {budget} attempts so far. Check stop and idle logic.")
        pid = trace[-1]
        action, after = "idle", ""
        if pid != -1:
            pc = registers[pid][0]
            guest = programs[pid]
            op, operand = guest[pc] if 0 <= pc < len(guest) else ("FAULT", 0)
            action = f"P{pid} {op} {operand}"
            after = f"pc{regs[pid][0]} a{regs[pid][1]}"
        print(f"{budget - 1:>4}  {action:<16}  {after:<11}  {str(ready):<10}  {str(pipe):<10}  {' '.join(states)}")
        registers = regs
        result = rules.audit(size, tables, states)
        if result[0] != "OK":
            raise SystemExit(f"Mapping audit failed at boundary {budget} with {result!r}")
        reason = rules.stop(states, budget, limit)
        if reason != "GO":
            print(reason, "  Events", events, "  Files", files, "  Free frames", result[1])
            break


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("image", type=Path, help="A Harbor boot image from programs/")
    parser.add_argument("--quantum", type=int, choices=range(1, 5))
    parser.add_argument("--frames", type=int, choices=range(1, 7))
    options = parser.parse_args()
    try:
        replay(json.loads(options.image.read_text(encoding="utf-8")), options.quantum, options.frames)
    except NotImplementedError as error:
        raise SystemExit(str(error)) from None
