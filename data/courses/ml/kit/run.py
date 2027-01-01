"""Run a single installed lesson function."""
import json
import sys

from rules import RULES


if len(sys.argv) != 2 or not sys.argv[1].isdigit() or not 1 <= int(sys.argv[1]) <= len(RULES):
    sys.exit("Try python3 run.py 1 with one lesson input on the next line.")
try:
    value = RULES[int(sys.argv[1]) - 1](*json.loads(input()))
except NotImplementedError as exc:
    sys.exit(str(exc))
print(json.dumps(value, separators=(",", ":")))
