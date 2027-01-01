"""Run one Harbor exercise on a single JSON input."""
import argparse
import json
import sys

import rules

NAMES = (
    "fetch",
    "arithmetic",
    "cpu",
    "console",
    "solo",
    "launch",
    "wake",
    "charge",
    "account",
    "rounds",
    "split_address",
    "translate",
    "reserve",
    "access",
    "release",
    "move",
    "read_byte",
    "write_byte",
    "file_call",
    "sessions",
    "channel",
    "notify",
    "exchange",
    "stop",
    "pipe_run",
    "audit",
    "devices",
    "simulate",
    "summary",
    "harbor",
)


def invoke(lesson, args):
    return getattr(rules, NAMES[lesson - 1])(*args)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("lesson", type=int, choices=range(1, 31))
    options = parser.parse_args()
    try:
        value = invoke(options.lesson, json.load(sys.stdin))
    except (NotImplementedError, ValueError) as problem:
        sys.exit(str(problem))
    print(json.dumps(value, separators=(",", ":")))
