"""Read the exercise's JSON input and call one installed lesson function."""
import argparse
import json
import sys

from sprig import NAMES, rules

cli = argparse.ArgumentParser(description=__doc__)
cli.add_argument("lesson", type=int, choices=range(1, 31))
number = cli.parse_args().lesson
try:
    function = getattr(rules, NAMES[number - 1])
    print(json.dumps(function(*json.load(sys.stdin)), separators=(",", ":"), sort_keys=True))
except NotImplementedError as error:
    cli.error(str(error))
