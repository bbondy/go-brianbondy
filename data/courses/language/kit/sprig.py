"""Run Sprig source with a mix of learner and reference components."""

import argparse
import json
import sys
from types import SimpleNamespace

import reference
import rules


NAMES = [name for name in vars(reference) if not name.startswith("_")]


def components(through):
    selected = {}
    for number, name in enumerate(NAMES, 1):
        module = rules if number <= through else reference
        selected[name] = getattr(module, name)
    return SimpleNamespace(**selected)


# Each uppercase letter is a nonterminal. The first alternative starts the grammar.
GRAMMAR = [
    ["E", ["let", "id", "=", "E", "in", "E"]],
    ["E", ["if", "E", "then", "E", "else", "E"]],
    ["E", ["fn", "id", "=>", "E"]],
    ["E", ["rec", "id", "id", "=>", "E", "in", "E"]],
    ["E", ["S", "R"]],
    ["R", ["<", "S"]], ["R", []],
    ["S", ["P", "T"]],
    ["T", ["+", "P", "T"]], ["T", ["-", "P", "T"]], ["T", []],
    ["P", ["A", "M"]],
    ["M", ["*", "A", "M"]], ["M", []],
    ["A", ["B", "K"]],
    ["K", ["(", "E", ")", "K"]], ["K", []],
    ["B", ["id"]], ["B", ["num"]], ["B", ["true"]], ["B", ["false"]],
    ["B", ["(", "E", ")"]],
]


def analysis(r):
    empty = r.nullable(GRAMMAR)
    starts = r.first(GRAMMAR, empty)
    after = r.follow("E", GRAMMAR, empty, starts)
    rows, table = [], []
    for left, right in GRAMMAR:
        on = r.predict(right, empty, starts, after[left])
        rows.append([left, on])
        table.extend([left, t, right] for t in on)
    if r.conflicts(rows):
        raise ValueError("Grammar conflict")
    return empty, starts, after, table


def parse(source, r, trace=False):
    def problem(message, offset):
        line, column = r.position(source, offset)
        raise ValueError(f"Line {line}, column {column}. {message}")

    if len(source) > 2000 or not source.isascii():
        raise ValueError("Use at most 2000 ASCII characters.")
    tokens = r.scan(source)
    if tokens and tokens[0] == "error":
        problem("Unknown character", tokens[1])
    if len(tokens) > 180:
        raise ValueError("Use at most 180 tokens.")
    kinds = []
    for word, offset in tokens:
        kind = r.category(word)
        if kind == "id" and not r.identifier(word):
            problem("Invalid identifier", offset)
        if word[0] in "=+-*<()" and r.longest(source, offset, list("=+-*<()") + ["=>"]) != word:
            problem("Scanner and punctuation rules disagree", offset)
        if kind == "num" and len(word) > 9:
            problem("Use at most nine digits", offset)
        kinds.append(kind)
    _, _, _, table = analysis(r)
    error = r.recognize("E", kinds, table)
    if error != -1:
        offset = tokens[error][1] if error < len(tokens) else len(source)
        problem("Unexpected " + (tokens[error][0] if error < len(tokens) else "end"), offset)

    # Check a second trace against the recognizer. Only the expansion consumes a rule.
    stream = kinds + ["$"]
    stack = ["$", "E"]
    history = []
    cursor = 0
    while stack:
        top = stack[-1]
        state = r.step(stack, stream[cursor], table)
        if not state:
            raise ValueError("Trace disagrees with recognizer")
        action, new = state
        if trace:
            print(" ".join(stack), "|", stream[cursor], "|", action)
        if action == "expand":
            history.append([top, new[len(stack) - 1:][::-1]])
        elif action == "read":
            cursor += 1
        stack = new
    if r.derive("E", history) != kinds:
        raise ValueError("Derivation disagrees with input")

    choices = iter(history)
    lexemes = iter(word for word, _ in tokens)

    def build(symbol):
        if not symbol.isupper():
            return next(lexemes)
        left, right = next(choices)
        if left != symbol:
            raise ValueError("Invalid expansion order")
        return [left] + [build(child) for child in right]

    concrete = build("E")
    if r.leaves(concrete) != [word for word, _ in tokens]:
        raise ValueError("Concrete tree loses tokens")

    def lower(node):
        if isinstance(node, str):
            return node
        tag, *parts = node
        kids = [lower(p) for p in parts]
        if tag == "B":
            return r.compact(kids)
        if tag == "K":
            return [kids[1]] + kids[3] if kids else []
        if tag == "A":
            return r.calls(*kids)
        if tag in ("M", "T"):
            return kids[:2] + kids[2] if kids else []
        if tag == "R":
            return kids
        if tag == "P":
            return r.products([kids[0]] + kids[1])[0]
        if tag == "S" or (tag == "E" and len(kids) == 2):
            return r.fold([kids[0]] + kids[1])
        return r.compact(kids)

    return lower(concrete)


def execute(tree, limit, r, trace=False):
    """Use the small semantic components. A closure captures visible bindings once."""
    fuel = limit

    def visit(node, env):
        nonlocal fuel
        spent = r.budget(fuel, [1])
        if spent[0] == "stop":
            raise ValueError("fuel")
        fuel = spent[1]
        tag, *parts = node
        if trace:
            print(f"{fuel:3} {tag:6} " + " ".join(key for key, _ in env))
        if tag in ("num", "bool"):
            return parts[0]
        if tag == "name":
            result = r.lookup(env, parts[0])
            if result == "unbound":
                raise ValueError(result)
            return result
        if tag == "bin":
            op, left, right = parts
            value = r.primitive(op, visit(left, env), visit(right, env))
            if value == "type":
                raise ValueError(value)
            if type(value) is int and value.bit_length() > 512:
                raise ValueError("integer limit")
            return value
        if tag == "if":
            condition = visit(parts[0], env)
            chosen = r.select(condition, parts[1], parts[2])
            if chosen == "type":
                raise ValueError(chosen)
            return visit(chosen, env)
        if tag == "let":
            name, value, body = parts
            return visit(body, r.extend(env, [[name, visit(value, env)]]))
        if tag == "fn":
            return ["closure", parts[0], parts[1], r.capture(env, r.free(node)), None]
        if tag == "rec":
            name, param, body, use = parts
            saved = r.capture(env, r.free(body))
            closure = r.recursive(name, param, body, saved)
            if closure == "duplicate":
                raise ValueError(closure)
            return visit(use, r.extend(env, [[name, closure]]))
        fn = visit(parts[0], env)
        arg = visit(parts[1], env)
        if not isinstance(fn, list):
            raise ValueError("type")
        _, parameter, body, saved, name = fn
        if name is not None:
            saved = r.extend(saved, [[name, fn]])
        return visit(body, r.activate(saved, parameter, arg))

    try:
        value = visit(tree, [])
        return "function" if isinstance(value, list) else value
    except ValueError as error:
        return str(error)


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--through", type=int, default=0, metavar="N",
                     help="Use your rules through lesson N and the reference thereafter.")
    cli.add_argument("--fuel", type=int, default=300)
    cli.add_argument("--trace", action="store_true")
    cli.add_argument("--grammar", action="store_true")
    cli.add_argument("--tree", action="store_true")
    args = cli.parse_args()
    if not 0 <= args.through <= 30 or not 0 <= args.fuel <= 500:
        cli.error("Use 0–30 lessons and 0–500 steps.")
    r = components(args.through)
    try:
        if args.grammar:
            empty, starts, after, table = analysis(r)
            for symbol in starts:
                print(symbol, "nullable", symbol in empty, "FIRST", starts[symbol], "FOLLOW", after[symbol])
            print(len(table), "table entries")
            print(r.shapes(4), "possible trees for four operands without grouping rules")
            return
        tree = parse(sys.stdin.read(2001), r, args.trace)
        if args.tree:
            print(json.dumps(tree, separators=(",", ":")))
        value = execute(tree, args.fuel, r, args.trace)
        if value not in ("integer limit", "fuel"):
            if args.through >= 25 and all(f'"{tag}"' not in json.dumps(tree) for tag in ("fn", "call", "rec")):
                if json.dumps(value) != json.dumps(r.local(tree, [])):
                    raise ValueError("Local evaluator disagrees")
            if args.through == 30 and json.dumps(value) != json.dumps(r.interpret(tree, args.fuel)):
                raise ValueError("Final evaluator disagrees")
        print(json.dumps(value))
    except (NotImplementedError, ValueError) as error:
        cli.error(str(error))


if __name__ == "__main__":
    main()
