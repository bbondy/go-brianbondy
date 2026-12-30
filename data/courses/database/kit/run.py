"""Run one rule from your installed rule list on one exercise input."""
import json
import sys

from rules import RULES

if len(sys.argv) != 2 or not sys.argv[1].isdigit() or not 1 <= int(sys.argv[1]) <= len(RULES):
    sys.exit("Choose a rule from 1 to 30. Example: python3 run.py 7")
rule = RULES[int(sys.argv[1]) - 1]
try:
    result = rule(*json.load(sys.stdin))
except NotImplementedError as error:
    sys.exit(str(error))
print(json.dumps(result, separators=(",", ":")))
