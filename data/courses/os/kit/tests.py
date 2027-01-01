"""Run the first N units of Harbor. Use --through to stop early in a unit."""
import argparse
import json
from pathlib import Path

import rules
from run import invoke


def check(label, actual, expected):
    if json.dumps(actual, separators=(",", ":")) != expected:
        raise SystemExit(f"{label}\nExpected {expected}\nReceived {actual!r}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("unit", nargs="?", type=int, choices=range(1, 7), default=6)
    parser.add_argument("--through", type=int, choices=range(1, 31))
    args = parser.parse_args()
    through = args.through or args.unit * 5
    examples = json.loads(Path(__file__).with_name("examples.json").read_text(encoding="utf-8"))
    for number, group in enumerate(examples[:through], 1):
        for text, answer in group:
            check(f"Lesson {number} on {text}", invoke(number, json.loads(text)), answer)
        if number == 6:
            contexts, _ = rules.launch([0, 0])
            contexts[0][1] = 99
            check("Contexts must stay independent", contexts[1], "[0,0]")
        if number == 13:
            tables = [[-1] * 4 for _ in range(2)]
            rules.reserve(2, tables, 1, 2)
            check("Install the mapping in the supplied table", tables, "[[-1,-1,-1,-1],[-1,-1,0,-1]]")
        if number % 5 == 0:
            print(f"Passed unit {number // 5}")
    print(f"Passed {3 * through} input checks through lesson {through}.")


if __name__ == "__main__":
    try:
        main()
    except NotImplementedError as problem:
        raise SystemExit(str(problem)) from None
