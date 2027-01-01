"""Run from a trusted workbook. Executes your own local lesson programs."""

import argparse
import json
import subprocess
import sys
from pathlib import Path
from itertools import permutations
from extra_cases import generate

ROOT = Path(__file__).resolve().parent


def ask(n, data):
    here = ROOT / "lessons" / f"{n:02d}"
    if not (here / "solution.py").is_file():
        sys.exit(f"Missing {here}/solution.py. See README.md for setup.")
    try:
        run = subprocess.run(
            [sys.executable, "solution.py"],
            cwd=here,
            text=True,
            input=json.dumps(data) + "\n",
            capture_output=True,
            timeout=10,
        )
        if run.returncode:
            sys.exit(f"Lesson {n} stopped on {data}\n{run.stderr[:600]}")
        return json.loads(run.stdout)
    except (subprocess.TimeoutExpired, ValueError) as exc:
        sys.exit(
            f"Lesson {n} on {data} needs one JSON answer in ten seconds. {exc}"
        )


def verify(condition, reason):
    if not condition:
        sys.exit("Check failed. " + reason)


def demonstration(unit):
    if unit == 1:
        a, b = [[4, 0], [6, 2]], [[4, 6], [0, 2]]
        cells = ask(4, [a, b])
        for r, c in cells:
            verify(
                r in ask(2, [a, c]),
                "A stable row must be a best response.",
            )
            print(
                "Stable",
                r,
                c,
                "earns",
                ask(1, [a, b, r, c]),
                "and admits",
                ask(5, [a, b, r, c]),
                "Pareto improvements",
            )
    elif unit == 2:
        a, b = [[3, 0], [0, 1]], [[0, 1], [3, 0]]
        p, q = ask(9, [a, b])
        verify(q == ask(8, a), "Column must make Row indifferent.")
        p, q = [100 * x // y for x, y in [p, q]]
        gains = ask(10, [a, b, p, q])
        verify(
            gains == [0, 0],
            "An exact equilibrium should have zero gains.",
        )
        print("Use top and left at", p, q, "percent. Gains", gains)
    elif unit == 3:
        a, b = [[-6, 3], [0, 0]], [[-6, 0], [3, 0]]
        for w in ([[0, 2], [2, 0]], [[1, 1], [1, 1]]):
            print(
                "Left given top",
                ask(13, [w, 0]),
                "flip gains",
                ask(14, [a, b, w]),
            )
        h = [1, 0, 0, 1, 0]
        print(
            "Regret of empirical best replies",
            ask(11, [a, list(zip(ask(12, [a, h]), h))]),
        )
    elif unit == 4:
        print("Patience threshold", ask(19, [5, 3, 1]))
        for k in "CDTG":
            results = [ask(20, ["T", k, t, 1])[0] for t in range(1, 6)]
            flow = [a - b for a, b in zip(results, [0] + results)]
            print(
                "Copycat against",
                k,
                "earns",
                flow,
                "with present value",
                ask(18, [3, 4, flow]),
            )
    elif unit == 5:
        for rivals in [[2, 3], [9, 8], [12, 10]]:
            first = ask(24, [[9, 9, 9], [9] + rivals])
            gain = ask(25, [9, rivals])
            verify(
                gain[1] == 0,
                "Truthful second-price bidding should have no profitable deviation.",
            )
            print("Rivals", rivals, "invoice", first, "gains", gain)
    elif unit == 6:
        v = [0, 0, 1, 0, 1, 1, 1]
        credits = [ask(29, [v, p]) for p in permutations(range(3))]
        shares = ask(30, v)
        verify(
            shares == list(map(sum, zip(*credits))),
            "Scaled Shapley credits disagree with arrival orders.",
        )
        print(
            "Sixths",
            shares,
            "in core?",
            ask(28, [[6 * x for x in v], shares]),
        )
    elif unit == 7:
        town = [6, 2, 0, 0, 10]
        print("Optimum", ask(33, town), "worst ratio", ask(34, town))
        for x in ask(32, town):
            print("Stable load", x, "cost", ask(31, town + [x]))
            verify(
                len(ask(35, town + [x])) == 1,
                "No driver should move at an equilibrium.",
            )
    else:
        p, q = (
            [[0, 1, 2], [0, 2, 1], [1, 2, 0]],
            [[1, 0, 2], [0, 2, 1], [2, 1, 0]],
        )
        result = ask(37, [p, q])
        verify(
            not ask(36, [p, q, result]),
            "The proposal algorithm returned a blocking pair.",
        )
        print("Stable assignment", result)
        for town in json.loads((ROOT / "towns.json").read_text()):
            n, a, b, c, d, k = town
            reports = []
            for t in range(k + 1):
                loads = ask(32, [n, a, b + t, c, d])
                times = [ask(31, [n, a, b, c, d, x]) for x in loads]
                reports.append((max(times), t, loads))
                print("Toll", t, "loads", loads, "time", times)
            cost, t, loads = min(reports)
            choice = ask(40, town)
            verify(
                choice == [t, cost, loads],
                f"Lessons 31, 32 and 40 disagree for {town}",
            )
            print(
                "Recommendation",
                choice,
                "unconstrained optimum",
                ask(33, town[:5]),
            )
            print(
                "Adaptive charges at first selected load",
                ask(39, town[:5] + [loads[0]]),
            )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("unit", type=int, choices=range(1, 9))
    args = parser.parse_args()
    for n in range(args.unit * 5 - 4, args.unit * 5 + 1):
        for seed in [17, 42, 99]:
            data, want = generate(n, seed)
            actual = ask(n, json.loads(data))
            verify(
                json.dumps(actual, separators=(",", ":")) == want,
                f"Lesson {n}, seed {seed}, input {data}. Got {actual}. Expected {want}",
            )
    demonstration(args.unit)
    print("Passed unit", args.unit)
