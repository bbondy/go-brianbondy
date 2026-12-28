"""Offline course checker. Only run programs you trust on your own computer."""
import argparse
import base64
import gzip
import hashlib
import json
import subprocess
import sys
import tempfile


def matches(actual, expected):
    if isinstance(expected, dict):
        return (isinstance(actual, dict) and actual.keys() == expected.keys()
                and all(matches(actual[k], v) for k, v in expected.items()))
    if isinstance(expected, list):
        return (isinstance(actual, list) and len(actual) == len(expected)
                and all(matches(a, b) for a, b in zip(actual, expected)))
    if type(actual) not in (int, float):
        return False
    if int(expected) == expected:
        return actual == expected
    return abs(actual - expected) <= 1e-6 + 1e-5 * abs(expected)


def check(case, command):
    data = (case["input"] + "\n").encode()
    with tempfile.TemporaryFile() as output:
        try:
            result = subprocess.run(command, input=data, stdout=output, timeout=10)
        except subprocess.TimeoutExpired:
            sys.exit("Timed out after 10 seconds. Check for an infinite loop.")
        except OSError as err:
            sys.exit(f"Cannot start your program: {err}")
        if result.returncode:
            sys.exit(f"Program exited with status {result.returncode}.")
        output.seek(0)
        raw = output.read(2_000_001)
    if len(raw) > 2_000_000:
        return "Too much output (limit 2 MB)."
    if "hash" in case:
        text = raw.replace(b"\r\n", b"\n")
        if text.endswith(b"\n"):
            text = text[:-1]
        if hashlib.sha256(text).hexdigest() == case["hash"]:
            return None
    else:
        try:
            if matches(json.loads(raw.decode()), case["expected"]):
                return None
        except (ValueError, OverflowError, RecursionError):
            return "Print a single valid JSON value."
    return f"Incorrect output. Got {raw[:120]!r}"


def main(encoded):
    problems = json.loads(gzip.decompress(base64.b64decode(encoded)))
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("lesson", type=int, help="number shown on the course page")
    parser.add_argument("command", nargs=argparse.REMAINDER, help="your program and its arguments")
    args = parser.parse_args()
    problem = problems.get(str(args.lesson))
    if not problem:
        parser.error("Choose a lesson with code checks: " + ", ".join(problems))
    if not args.command:
        parser.error("Add your run command, for example ./solution or python3 solution.py")
    cases = problem["cases"]
    failures = set()
    passed = 0
    for index, case in enumerate(cases, 1):
        print(f"Case {index}/{len(cases)}", end="  ", flush=True)
        error = check(case, args.command)
        if error is None:
            passed += 1
            print("PASS")
        else:
            failures.add(case.get("group", 1))
            print(error)
            print("Input (first 160 characters):", case["input"][:160])
    print(f"{passed}/{len(cases)} passed.")
    points = problem.get("points")
    if points:
        score = sum(p for i, p in enumerate(points, 1) if i not in failures)
        print(f"Contest score: {score}/{sum(points)}")
    if failures:
        sys.exit(1)
    print("Paste this code in the lesson to save progress:")
    print(problem["code"])


# The workbook appends a compressed copy of this course's test cases below.
