"""Run a milestone with learner code through the requested lesson."""

import argparse
from pathlib import Path
import json

from extra_cases import generate
from sprig import analysis, components, execute, NAMES, parse


def check(actual, expected, note):
    def dump(value):
        return json.dumps(value, sort_keys=True, separators=(",", ":"))
    if dump(actual) != dump(expected):
        raise AssertionError(f"{note}\nExpected {dump(expected)}\nReceived {dump(actual)}")


def test(through):
    r = components(through)
    for k, name in enumerate(NAMES[:through], 1):
        for seed in range(20):
            text, result = generate(k, seed + 42)
            actual = getattr(r, name)(*json.loads(text))
            check(actual, json.loads(result), f"Lesson {k}, {name}, input {text}")
    check(r.shapes(5), 14, "Root splits")
    empty, starts, after, table = analysis(r)
    check(empty, ["K", "M", "R", "T"], "Empty suffixes")
    check(starts["K"], ["("], "Call starter")
    check(after["E"], ["$", ")", "else", "in", "then"], "Expression boundary")
    check(len(table), 62, "Predictive table")
    trials = [
        ("2 + 3 * 5", 20, 17),
        ("11 - 4 - 3", 20, 4),
        ("(11 - 4) * 3", 20, 21),
        ("true * 8", 20, "type"),
        ("if 0 then 3 else 4", 20, "type"),
        ("true + lost", 20, "unbound"),
        ("if true then false else lost", 3, False),
        ("let x = 3 in (let x = x + 2 in x) + x", 30, 8),
        ("fn x => absent", 1, "function"),
        ("(fn x => x + x)(7)", 6, 14),
        ("(fn x => x + x)(7)", 5, "fuel"),
        ("rec f f => f in 3", 10, "duplicate"),
        ("rec spin n => spin(n) in spin(0)", 100, "fuel"),
        ("let f = fn n => x in let x = 2 in f(1)", 30, "unbound"),
    ]
    for name, expected in [("closure", 6), ("factorial", 24), ("iterate", 48)]:
        text = Path(__file__).with_name(name + ".spr").read_text(encoding="utf-8")
        trials.append((text, 300, expected))
    for source, fuel, expected in trials:
        tree = parse(source, r)
        check(execute(tree, fuel, r), expected, source)
        check(r.interpret(tree, fuel), expected, source + " (single evaluator)")
    for source in ["", "1 2", "1 <", "1 < 2 < 3", "if true then 3", "a()", "fn x = x", "let x = 2 in @"]:
        try:
            parse(source, r)
        except ValueError as error:
            if not str(error).startswith("Line "):
                raise
        else:
            raise AssertionError(f"Accepted malformed input {source!r}")
    print(f"Through lesson {through}. Grammar, programs and diagnostics passed.")


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("through", type=int, choices=range(31))
    try:
        test(cli.parse_args().through)
    except NotImplementedError as error:
        cli.error(str(error))
