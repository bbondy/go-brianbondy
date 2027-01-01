"""Small constructive oracles. Each template has a known result before serialization."""

import json
import math
import random
import re


def generate(lesson, seed):
    args, value = construct(lesson, random.Random(seed + 10173), seed + 37)
    return tuple(json.dumps(x, separators=(",", ":"), sort_keys=True) for x in (args, value))


def construct(k, r, seed):
    def pick(*options):
        return options[seed % len(options)]

    x, y, z = r.sample(list("abmpqxyz"), 3)
    a, b, c = [r.randint(1, 30) for _ in range(3)]
    if k == 1:
        line = "".join(r.choices("ab \n\t", k=r.randrange(24)))
        i = pick(0, len(line), r.randint(0, len(line)), r.randint(0, len(line)))
        return [line, i], [line[:i].count("\n") + 1, i - line.rfind("\n", 0, i)]
    if k == 2:
        word = pick(x + "_" + str(b), "", "3" + x, "_" + x, x + y + "A", x + "!", "in", x * a)
        return [word], bool(re.fullmatch("[a-z][a-z0-9_]*", word))
    if k == 3:
        tail = pick("==>", "=>", "==", "+", "*", "", "=<")
        marks = ["=", "==", "=>", "==>", "+"]
        r.shuffle(marks)
        marks = marks[:r.randint(1, 5)]
        return [x * b + tail, b, marks], next((tail[:i] for i in range(len(tail), 0, -1)
                                              if tail[:i] in marks), "")
    if k == 4:
        key = r.choice("let in if then else fn rec true false".split())
        return pick(([key], key), ([key + x], "id"), ([str(a * b)], "num"),
                    ([x + "_" + str(c)], "id"), (["=>"], "=>"), (["("], "("),
                    (["0" * b], "num"), (["+"], "+"))
    if k == 5:
        s = pick(f"fn {x}=>{x}*{b}", f"let {x}_{a}={c}\nin {x}_{a}", " " * a,
                 f"{a}{x} + {b}", x * a + "_@", f"({x} < {a})", f"{x}==>{b}",
                 f"{a} > {x}", f"if true then {a} else {b}", f"\t{x}({a})")
        tokens = []
        for m in re.finditer(r"[a-z][a-z_0-9]*|[0-9]+|=>|[=+*()<\-]|\S", s):
            if m.group() in ("@", ">"):
                return [s], ["error", m.start()]
            tokens.append([m.group(), m.start()])
        return [s], tokens
    if k == 6:
        first = ["S", [x, "A", "B"]]
        second = ["A", [y]]
        final = ["B", []]
        steps, answer = pick(([], ["S"]), ([first], [x, "A", "B"]),
                             ([first, final], None), ([first, second], [x, y, "B"]),
                             ([first, second, final], [x, y]),
                             ([first, second, final, final], None),
                             ([["S", []]], []), ([first, ["A", ["A", y]]], [x, "A", y, "B"]))
        return ["S", steps], answer
    if k == 7:
        words = r.choices([x, y, z, "id", "+", "num"], k=seed % 10)
        tree = ["T"]
        for word in reversed(words):
            tree = ["T", ["B", word], tree] if r.randrange(2) else ["T", word, ["A"], tree]
        return [tree], words
    if k == 8:
        n = seed % 20 + 1
        return [n], math.comb(2 * n - 2, n - 1) // n
    if 9 <= k <= 11:
        # S -> A B, A -> x | empty, B -> y | empty, with optional indirection.
        u, v, w = r.sample(list("ABCDEG"), 3)
        nullable_left = bool(seed & 1)
        nullable_right = bool(seed & 2)
        chain = bool(seed & 4)
        rules = [["S", [u, v]], [u, [w if chain else x]], [v, [y]]]
        empty = []
        starts = {"S": sorted([x, y] if nullable_left else [x]), u: [x], v: [y]}
        after = {"S": ["$"], u: sorted([y, "$"] if nullable_right else [y]), v: ["$"]}
        if chain:
            rules.extend([[w, [x]], [w, [u]]])
            starts[w] = [x]
            after[w] = after[u]
        if nullable_left:
            rules.append([u, []])
            empty.extend([u, w] if chain else [u])
        if nullable_right:
            rules.append([v, []])
            empty.append(v)
        if nullable_left and nullable_right:
            empty.append("S")
        if seed & 8:
            rules.append([v, [z, v]])
            starts[v] = sorted([y, z])
            if nullable_left:
                starts["S"] = sorted([x, y, z])
            after[u] = sorted(after[u] + [z])
            if chain:
                after[w] = after[u]
        r.shuffle(rules)
        if k == 9:
            return [rules], sorted(empty)
        if k == 10:
            return [rules, sorted(empty)], starts
        return ["S", rules, sorted(empty), starts], after
    if k == 12:
        right, result = pick(([], ["$"]), (["A"], [x, "$"]), (["B"], [y]),
                             (["A", "B"], [x, y]), (["A", z], [x, z]),
                             (["B", "A"], [y]), (["A", "A"], [x, "$"]), ([z], [z]))
        return [right, ["A"], {"A": [x], "B": [y]}, ["$"]], sorted(result)
    if k == 13:
        rows = []
        for _ in range(1 + seed % 8):
            rows.append([r.choice("ABC"), r.sample([x, y, z, "$"], r.randrange(5))])
        pairs = [[left, symbol] for left, symbols in rows for symbol in symbols]
        return [rows], sorted([list(pair) for pair in set(map(tuple, pairs))
                               if pairs.count(list(pair)) > 1])
    if k in (14, 15):
        table = [["S", x, [x, "S", y]], ["S", z, [z]], ["A", "$", []]]
        if k == 14:
            head = ["$", y]
            stack, look, result = pick((head + ["S"], x, ["expand", head + [y, "S", x]]),
                                       (head + ["S"], y, None), (head, y, ["read", ["$"]]),
                                       (head, x, None), (["$"], z, None), (["$"], "$", ["accept", []]),
                                       (["$", "A"], "$", ["expand", ["$"]]),
                                       (["$", "S"], z, ["expand", ["$", z]]))
            return [stack, look, table], result
        n = r.randrange(1, 7)
        whole = [x] * n + [z] + [y] * n
        tokens, result = pick((whole, -1), (whole[:-1], 2 * n), (whole + [x], len(whole)),
                              ([], 0), ([z], -1), ([x] * n + [y], n), ([y], 0), (whole[:-1] + [z], 2 * n))
        return ["S", tokens, table], result
    p, q, t = ["num", a], ["num", b], ["num", c]
    X, Y, Z = ["name", x], ["name", y], ["name", z]
    if k == 16:
        args = [p, X, q, Y][:seed % 5]
        expected = Z
        for arg in args:
            expected = ["call", expected, arg]
        return [Z, args], expected
    if k in (17, 18):
        op = r.choice("+-")
        pair = ["bin", op, p, q]
        items, result = pick(([p], [p]), ([p, op, q], [p, op, q]),
                             ([p, "*", q], [["bin", "*", p, q]]),
                             ([p, "*", q, "*", t], [["bin", "*", ["bin", "*", p, q], t]]),
                             ([p, op, q, "*", t], [p, op, ["bin", "*", q, t]]),
                             ([p, "*", q, op, t], [["bin", "*", p, q], op, t]),
                             ([p, op, q, "-", t], [p, op, q, "-", t]))
        if k == 17:
            return [items], result
        items, result = pick(([p], p), ([p, op, q], pair), ([p, op, q, "-", t], ["bin", "-", pair, t]),
                             ([X, "<", q], ["bin", "<", X, q]),
                             ([X, "-", Y, "-", Z], ["bin", "-", ["bin", "-", X, Y], Z]),
                             ([p, op, q, op, t], ["bin", op, pair, t]))
        return [items], result
    if k == 19:
        parts, result = pick(([x], X), (["0" + str(a)], p), (["false"], ["bool", False]),
                             (["true"], ["bool", True]), (["(", X, ")"], X),
                             (["let", x, "=", p, "in", X], ["let", x, p, X]),
                             (["fn", y, "=>", X], ["fn", y, X]),
                             (["if", X, "then", q, "else", Y], ["if", X, q, Y]),
                             (["rec", x, y, "=>", Y, "in", X], ["rec", x, y, Y, X]))
        return [parts], result
    if k == 20:
        return pick((["+", a, b], a + b), (["-", b, c], b - c), (["*", -a, b], -a*b),
                    (["<", b, a], b < a), (["<", a, a], False), (["+", True, b], "type"),
                    (["*", a, False], "type"), (["-", a, b], a - b))
    env = [[x, a], [y, b], [x, c]]
    if k == 21:
        name = pick(x, y, z)
        return [env, name], {x: c, y: b, z: "unbound"}[name]
    if k == 22:
        initial = env[:2]
        changes, result = pick(([], initial), ([[x, c]], [[y, b], [x, c]]),
                               ([[z, c]], initial + [[z, c]]),
                               ([[x, c], [x, True]], [[y, b], [x, True]]),
                               ([[y, 0], [x, b]], [[y, 0], [x, b]]))
        return [initial, changes], result
    add = ["bin", "+", X, Y]
    test = ["bin", "<", p, q]
    if k == 23:
        tree, names = pick((p, []), (X, [x]), (["fn", x, add], [y]),
                           (["let", x, X, X], [x]), (["if", X, X, Y], [x, y]),
                           (["rec", x, y, add, ["call", X, Z]], [z]),
                           (["rec", x, y, add, Y], [y]), (["let", x, Y, ["fn", y, X]], [y]))
        return [tree], sorted(names)
    if k == 24:
        condition = pick(False, True, 0, 1, a, -b)
        return [condition, X, p], pick(p, X, "type", "type", "type", "type")
    if k == 25:
        tree, value = pick((add, b + c), (["let", x, add, X], b + c), (Z, "unbound"),
                           (["if", test, p, q], min(a, b)), (["if", X, q, t], "type"),
                           (["bin", "+", test, p], "type"), (["if", ["bool", True], X, Z], c),
                           (["let", y, Z, p], "unbound"))
        return [tree, env], value
    if k == 26:
        names = r.sample([x, y, z], seed % 4)
        return [env, names], [pair for pair in env[1:] if pair[0] in names]
    if k == 27:
        saved = [[x, a], [y, b]]
        param = pick(x, y, z)
        arg = pick(c, False, 0, -b)
        return [saved, param, arg], {x: [[y, b]], y: [[x, a]], z: saved}[param] + [[param, arg]]
    if k == 28:
        param = pick(x, y, z)
        saved = [[x, a], [y, b]]
        result = "duplicate" if param == x else ["closure", param, add, [] if param == y else [[y, b]], x]
        return [x, param, add, saved], result
    if k == 29:
        costs = [r.randrange(5) for _ in range(seed % 12)]
        limit = pick(0, sum(costs), a, b)
        for i in range(len(costs)):
            if sum(costs[:i + 1]) > limit:
                return [limit, costs], ["stop", i, limit - sum(costs[:i])]
        return [limit, costs], ["ok", limit - sum(costs)]
    if k == 30:
        fn = ["fn", y, add]
        lexical = ["let", x, p, ["let", z, fn, ["let", x, q, ["call", Z, t]]]]
        recur = ["call", Z, ["bin", "-", X, ["num", 1]]]
        countdown = ["if", ["bin", "<", X, ["num", 1]], q, recur]
        return pick(([lexical, 20], a + c), ([fn, 1], "function"), ([lexical, 2], "fuel"),
                    ([["call", p, Z], 4], "unbound"), ([["call", p, q], 3], "type"),
                    ([["rec", z, x, countdown, ["call", Z, ["num", a % 6]]], 100], b),
                    ([["rec", z, x, recur, ["call", Z, p]], c], "fuel"),
                    ([["rec", z, z, q, p], a], "duplicate"),
                    ([["call", ["call", ["fn", x, fn], p], q], 12], a + b),
                    ([["if", test, p, q], 5], min(a, b)), ([p, 0], "fuel"))
    raise ValueError("Choose lesson 1 through 30.")
