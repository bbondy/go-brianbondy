"""Seeded practice for Write a Compiler. Uses only the Python 3.9+ standard library.

Work backwards from small trees, known control paths and deliberate faults.
The same tree can supply a source file, compact JSON or a bytecode listing.
"""

import itertools
import json
import operator
import random
import re


_LIMIT = 1_000_000
_KEYS = ("let", "set", "print", "if", "else", "repeat")
_NAMES = ("ink", "i", "i2", "pen", "neg", "print_", "letter", "repeat0", "if_1",
          "top", "elsewhere", "constructor", "k9", "sum_2", "v", "velocity")
_BINARY = ("+", "-", "*", "<", "==")
_OP = {"+": operator.add, "-": operator.sub, "*": operator.mul,
       "<": operator.lt, "==": operator.eq, "neg": operator.neg}
_INSTRUCTION = {"+": "ADD", "-": "SUB", "*": "MUL", "<": "LT", "==": "EQ", "neg": "NEG"}


def _json(tree):
    return json.dumps(tree, separators=(",", ":"))


def _lines(rows):
    return "\n".join(map(str, rows)) or "EMPTY"


def _number(rng):
    """Mix tiny constants, full-size operands and values near Chalk's limits."""
    mode = rng.randrange(5)
    if mode < 2:
        return rng.randint(0, 12)
    if mode == 2:
        return rng.randint(0, _LIMIT)
    return rng.choice((0, 1, 999, 1000, 1001, _LIMIT - 1, _LIMIT))


def _spelling(rng, value):
    if isinstance(value, int) and rng.randrange(6) == 0:
        return "0" * rng.choice((1, 1, 2, 3, 5)) + str(value)
    return str(value)


def _location(rng, mapped):
    text = "\n".join(
        rng.choice(("", "  ", "\t", "\t  ")) + rng.choice((
            "", "# ink", "print i;", f"let i={_number(rng)};", "}", "repeat i {",
        ))
        for _ in range(rng.randint(1, 12))
    ).rstrip() or "print 0;"
    special = [0, len(text) - 1] + [i for i, c in enumerate(text) if c == "\n"]
    offset = rng.choice(special) if rng.randrange(2) else rng.randrange(len(text))
    header = [offset]
    if mapped:
        # Select the active run first. Neither the offsets nor the run lengths
        # have to increase. The program counter can be past the final start.
        n = rng.choice((1, 100, rng.randint(2, 18), rng.randint(2, 18)))
        lengths = [rng.randint(1, 24) for _ in range(n)]
        starts = list(itertools.accumulate([0] + lengths[:-1]))
        chosen = rng.choice((0, n - 1, rng.randrange(n)))
        pc = starts[chosen] + rng.choice((0, lengths[chosen] - 1, rng.randrange(lengths[chosen])))
        offsets = [rng.randrange(len(text)) for _ in starts]
        offsets[chosen] = offset
        header = [f"{n} {pc}"] + [f"{i} {k}" for i, k in zip(starts, offsets)]
    before = text[:offset].split("\n")
    return _lines(header + [text]), f"{len(before)} {len(before[-1]) + 1}"


def _scanner(lesson, rng):
    if lesson == 2:
        text = rng.choice(("", "p_", "word", "*", "0x"))  # x separates digit runs
        for _ in range(rng.randint(0, 13)):
            if text:
                text += rng.choice(("x", " - ", ".", "a_", "!"))
            n = rng.choice((1, 12, rng.randint(2, 11)))
            text += str(rng.randrange(10 ** rng.randint(1, n))).zfill(n)
        text = (text or "name") + rng.choice(("", "_", "+ink", ";"))
        runs = re.finditer("[0-9]+", text)
        return text, _lines(f"{m.start()} {m[0]} {int(m[0])}" for m in runs)

    if lesson == 3:
        words = []
        text = rng.choice(("", "+", "=="))
        for _ in range(rng.randint(1, 20)):
            root = rng.choice(_KEYS + _NAMES[:5])
            word = root + rng.choice(("", "", "", "_", "__4", "s", str(rng.randrange(100))))
            if words:
                text += rng.choice((" ", "  ", "=", "+", "=+=", "++ "))
            text += word
            words.append(("KEY " if word in _KEYS else "NAME ") + word)
        return text, _lines(words)

    pieces = list("+-*<(){};=") + ["==", "===", "====", " ", "\n", "\t", "# ? ==\n"]
    pattern = ""
    if lesson == 5:
        pieces += list(_KEYS + _NAMES[:6]) + ["007", "0", "1000000", str(_number(rng))]
        pattern = r"[a-z][a-z0-9_]*|[0-9]+|"
    chunks = rng.choices(pieces, k=rng.randint(3, 36))
    if rng.randrange(4) == 0:
        faults = ["?", "!", "/", "_", "A"] + (["8", "q"] if lesson == 4 else [" 1000001"])
        chunks.insert(rng.randrange(len(chunks) + 1), rng.choice(faults))
    text = "".join(chunks).rstrip()
    if not text or rng.randrange(16) == 0:
        text = f"# skip {rng.randrange(1000)} ?\n\t# ==!"
    if lesson == 5 and rng.randrange(25) == 0:
        text = "0" * rng.randint(30, 500) + str(_number(rng))

    tokens = []
    for m in re.finditer(pattern + r"\s+|#[^\n]*|==|[-+*()<=;{}]|(?P<bad>.)", text):
        word = m[0]
        if m.lastgroup or (word.isdigit() and int(word) > _LIMIT):
            return text, f"ERROR {m.start()}" if lesson == 4 else "ERROR LEX"
        if not word.isspace() and not word.startswith("#"):
            tokens.append(f"{m.start()} {word}")
    return text, _lines(tokens)


def _groups(rng):
    # Grow a legal sequence, occasionally corrupt one required delimiter.
    pairs = rng.choice((256, rng.randint(2, 28), rng.randint(2, 28), rng.randint(1, 8)))
    deep = pairs == 256 and rng.randrange(2)
    chars = []
    pending = []
    peak = 0
    for _ in range(pairs):
        while not deep and pending and rng.randrange(2):
            chars.append(pending.pop())
        left, right = rng.choice(("()", "{}"))
        chars.append(left)
        pending.append(right)
        peak = max(peak, len(pending))
    chars += reversed(pending)
    if rng.randrange(2):
        pos = rng.randrange(len(chars))
        if rng.randrange(2):
            del chars[pos]
        else:
            chars[pos] = {"(": "{", "{": "(", ")": "}", "}": ")"}[chars[pos]]
        return "".join(chars), "ERROR SYNTAX"
    return "".join(chars), str(peak)


def _expr(rng, depth, names=_NAMES, ops=(*_BINARY, "neg"), signed=False):
    if depth == 0 or rng.randrange(5) == 0:
        if names and rng.randrange(3) == 0:
            return rng.choice(names)
        return _number(rng) * (-1 if signed and rng.randrange(2) else 1)
    tag = rng.choice(ops)
    children = [_expr(rng, depth - 1, names, ops, signed)
                for _ in range(1 if tag == "neg" else 2)]
    return [tag, *children]


def _infix(rng, tree, minimum=0):
    """Spell a tree with enough grouping to preserve its shape."""
    if not isinstance(tree, list):
        return [_spelling(rng, tree)]
    tag = tree[0]
    rank = {"<": 1, "==": 1, "+": 2, "-": 2, "*": 3, "neg": 4}[tag]
    if tag == "neg":
        words = ["-"] + _infix(rng, tree[1], rank)
    else:
        # A right child at the same precedence needs parentheses, as does
        # either comparison child of another comparison.
        words = _infix(rng, tree[1], rank + (rank == 1))
        words += [tag] + _infix(rng, tree[2], rank + 1)
    if rank < minimum or rng.randrange(6) == 0:
        return ["("] + words + [")"]
    return words


def _tokens(rng, body):
    words = []
    for tag, value, *rest in body:
        words.append(tag)
        if tag in ("let", "set"):
            words.extend([value, "="])
            value = rest[0]
        words.extend(_infix(rng, value))
        if tag in ("if", "repeat"):
            words += ["{"] + _tokens(rng, rest[0]) + ["}"]
            if tag == "if":
                words += ["else", "{"] + _tokens(rng, rest[1]) + ["}"]
        else:
            words.append(";")
    return words


def _source(rng, words):
    """Vary whitespace while keeping adjacent names and numerals separate."""
    if not words:
        return f"# no instructions here {rng.randrange(10000)} ?"
    if rng.randrange(3):
        # Use ordinary indentation most of the time, so a learner can walk
        # through each stage by hand. Some inputs stress token boundaries.
        text, previous, indent = "", "", 0
        for word in words:
            if word == "}":
                indent = max(0, indent - 1)
            if previous in (";", "{", "}") and word != "else":
                if previous == ";" and rng.randrange(9) == 0:
                    text += " # ignore ?"
                text += "\n" + "  " * indent
            elif previous and previous != "(" and word not in (";", ")"):
                text += " "
            text += word
            if word == "{":
                indent += 1
            previous = word
        return text

    text = words[0]
    for word in words[1:]:
        gap = rng.choice(("", " ", " ", "", "", "\n", "\t", " ", "", "# ?\n"))
        if (not gap and (text[-1].isalnum() or text[-1] == "_")
                and (word[0].isalnum() or word[0] == "_")):
            gap = " "
        text += gap + word
    return text


def _expressions(lesson, rng):
    if lesson == 7:
        count = rng.choice((0, 40, rng.randint(1, 39), rng.randint(1, 8), rng.randrange(41)))
        tree = _expr(rng, 0)
        if rng.randrange(3) == 0:
            tree = rng.choice((rng.randint(0, _LIMIT), rng.choice(_KEYS) + str(rng.randrange(100))))
        text = "- " * count + _spelling(rng, tree)
        for _ in range(count):
            tree = ["neg", tree]
        return text, _json(tree)
    if lesson == 8:
        tree = _expr(rng, 0)
        words = [_spelling(rng, tree)]
        for _ in range(rng.randint(0, 39)):
            tag, value = rng.choice("+-"), _expr(rng, 0)
            tree = [tag, tree, value]
            words += [tag, _spelling(rng, value)]
        return " ".join(words), _json(tree)
    if lesson == 9:
        tree = _expr(rng, 4, (), "+-*")
        return " ".join(_infix(rng, tree)), _json(tree)

    tree = _expr(rng, 4)
    words = _infix(rng, tree)
    if rng.randrange(24) == 0:
        # Exercise the full 80-token limit and right-associative unary minus.
        tree = rng.randint(0, _LIMIT)
        words = ["-"] * 79 + [str(tree)]
        for _ in range(79):
            tree = ["neg", tree]
        return _source(rng, words), _json(tree)
    mode = rng.randrange(10)
    if mode < 3:
        words += rng.choice([[";"], ["<", "0", "==", "1"], ["+"], [")"],
                             ["*", "repeat"], ["3"], ["=", "5"]])
    if mode in (0, 3):
        words.append(rng.choice(("?", "@", "1000001", "_name")))
        return _source(rng, words), "ERROR LEX"
    return _source(rng, words), "ERROR SYNTAX" if mode < 3 else _json(tree)


def _blocks(rng, depth, loops):
    """Literal-only blocks shared by the parser and forward-jump exercises."""
    body = []
    for _ in range(rng.randint(1, 2)):
        n = _number(rng) if loops else rng.choice((0, rng.randint(1, 100)))
        if not depth or rng.randrange(4) == 0:
            body.append(["print", n])
        elif loops and rng.randrange(2):
            child = _blocks(rng, depth - 1, loops) if rng.randrange(4) else []
            body.append(["repeat", n, child])
        else:
            arms = [_blocks(rng, depth - 1, loops) if rng.randrange(3) else [] for _ in range(2)]
            body.append(["if", n, *arms])
    return body


def _statements(lesson, rng):
    if lesson == 11:
        tree = []
        for _ in range(rng.randint(1, 16)):
            tag, leaf = rng.choice(("let", "set", "print")), _expr(rng, 0)
            tree.append([tag, leaf] if tag == "print" else [tag, rng.choice(_NAMES), leaf])
        flaws = ("let print = 7 ;", "set i == 7 ;", "print ;", "let 2 = a ;",
                 "print else ;", ";", "set i = 2", "print 1 + 1 ;")
    else:
        tree = _blocks(rng, 2, True)
        flaws = ("}", "print 1", "else { }", "if 0 { }", "repeat 0 { print ; }",
                 "if 1 { } else {", "repeat { }", "print 1 ; ;")
    words = _tokens(rng, tree)
    if rng.randrange(3) == 0:
        words += rng.choice(flaws).split()
        return " ".join(words), "ERROR SYNTAX"
    return " ".join(words), _json(tree)


def _events(rng):
    n = rng.choice((1, 100, rng.randint(2, 24), rng.randint(2, 24), rng.randint(2, 24)))
    names = rng.sample(_NAMES, len(_NAMES))
    fault_at = rng.randint(1, n) if rng.randrange(2) else None
    lines = [n]
    defined = []
    for i in range(1, n + 1):
        if i == fault_at:
            if defined and rng.randrange(2):
                lines.append("DEF " + rng.choice(defined))
                error = f"DUPLICATE {i}"
            else:
                lines.append(rng.choice(("READ ", "WRITE ")) + names[-1])
                error = f"UNKNOWN {i}"
        elif fault_at and i > fault_at:
            lines.append(rng.choice(("READ ", "WRITE ", "DEF ")) + rng.choice(_NAMES))
        elif not defined or (len(names) > 1 and rng.randrange(3) == 0):
            defined.append(names.pop(0))
            lines.append("DEF " + defined[-1])
        else:
            lines.append(rng.choice(("READ ", "WRITE ")) + rng.choice(defined))
    return _lines(lines), error if fault_at else f"OK {len(defined)}"


def _postfix(rng):
    # Combine complete fragments. Each fragment leaves exactly one result.
    def fragment(depth):
        if depth == 0 or rng.randrange(5) == 0:
            value = rng.choice((-1, 1)) * _number(rng)
            return [str(value)], value
        left, a = fragment(depth - 1)
        if rng.randrange(4) == 0:
            return left + ["NEG"], -a
        right, b = fragment(depth - 1)
        # Either the sum or the difference of two in-range values always fits.
        for tag in rng.sample("+-*", 3):
            value = _OP[tag](a, b)
            if abs(value) <= _LIMIT:
                return left + right + [_INSTRUCTION[tag]], value

    words, result = fragment(5)
    fault = rng.randrange(8)
    if fault == 0:
        words.insert(0, rng.choice(("ADD", "NEG", "MUL", "SUB")))
    elif fault == 1:
        words.append(rng.choice(("ADD", "SUB", "MUL")))
    elif fault == 2:
        words.append(str(rng.randint(-50, 50)))
    return " ".join(words), "ERROR STACK" if fault < 3 else str(result)


def _emit(tree):
    if isinstance(tree, str):
        return ["LOAD " + tree]
    if isinstance(tree, int):
        return [f"PUSH {tree}"]
    code = [line for child in tree[1:] for line in _emit(child)]
    return code + [_INSTRUCTION[tree[0]]]


def _listing(body):
    """Place symbolic labels first, then count real instructions between them."""
    stream = []
    counters = itertools.count()

    def block(statements):
        for tag, value, *rest in statements:
            if tag in ("let", "set"):
                stream.extend(_emit(rest[0]) + ["STORE " + value])
            elif tag == "print":
                stream.extend(_emit(value) + ["PRINT"])
            elif tag == "if":
                other, end = object(), object()
                stream.extend(_emit(value) + [("JZ", other)])
                block(rest[0])
                stream.extend([("JMP", end), other])
                block(rest[1])
                stream.append(end)
            else:
                head, end = object(), object()
                slot = "$" + str(next(counters))
                stream.extend(_emit(value) + ["COUNT", "STORE " + slot, head,
                                              "LOAD " + slot, ("JZ", end)])
                block(rest[0])
                stream.extend(["LOAD " + slot, "PUSH 1", "SUB", "STORE " + slot,
                               ("JMP", head), end])

    block(body)
    labels = {}
    code = []
    for item in stream:
        if isinstance(item, (str, tuple)):
            code.append(item)
        else:
            labels[item] = len(code)
    for i, item in enumerate(code):
        if isinstance(item, tuple):
            code[i] = f"{item[0]} {labels[item[1]]}"
    return code + ["HALT"]


def _flat(rng):
    names = rng.sample(_NAMES, rng.randint(1, 4))
    body = [["let", name, _expr(rng, 2, names[:i])] for i, name in enumerate(names)]
    for _ in range(rng.randint(1, 7)):
        value = _expr(rng, 2, names)
        tag = rng.choice(("print", "set"))
        body.append([tag, value] if tag == "print" else [tag, rng.choice(names), value])
    return body


def _program(rng):
    """Resolved programs with short bounded paths, even when a loop mutates its input."""
    mode = rng.randrange(20)
    if mode == 0:
        return []
    if mode <= 3:
        return _flat(rng)
    a, b = rng.sample(_NAMES, 2)
    start = rng.randint(0, 4)
    x = rng.randint(0, 70)
    body = [["let", a, start], ["let", b, x]]
    if mode <= 6:
        # A failing intermediate cannot be repaired by the next operation.
        amount = rng.randint(1, 1000)
        overflow = rng.choice([
            ["-", ["+", _LIMIT, amount], amount],
            ["+", ["-", ["neg", _LIMIT], amount], amount],
            ["*", 0, ["*", _LIMIT, amount + 1]],
        ])
        errors = [["print", overflow], ["repeat", rng.choice([1001, ["neg", amount]]), []]]
        rng.shuffle(errors)
        body += [["print", b], ["if", rng.choice([0, a, ["neg", amount]]), errors, [["print", a]]]]
    elif mode <= 8:
        count = rng.choice([0, 1, 999, 1000, 1001, ["neg", 1], ["+", _LIMIT, 1]])
        body += [["repeat", count, []], ["print", _expr(rng, 2, [a, b])]]
    elif mode <= 11:
        # A comparison inside a comparison forces parentheses in the source.
        test = ["==", ["<", b, rng.randint(0, 70)], rng.randrange(2)]
        yes = [["print", _expr(rng, 3, [a, b])]] if rng.randrange(3) else []
        no = [["set", b, ["neg", b]]] if rng.randrange(3) else []
        body += [["if", test, yes, no], ["print", b]]
    else:
        update = [rng.choice("+-*"), b, rng.choice((a, rng.randint(0, 9)))]
        test = [rng.choice(("<", "==")), a, rng.randint(0, 4)]
        inner = ["repeat", rng.randint(0, 3), [["print", b]]]
        change = ["set", a, [rng.choice("+-"), a, 1]]
        loop = [["set", b, update], ["if", test, [inner], [["print", ["neg", a]]]], change]
        body.append(["repeat", a, loop])
        if rng.randrange(2):
            body.append(["repeat", rng.randrange(3), [["print", a]]])
        body.append(["print", b])
    return body


def _bad_names(rng):
    a, b = rng.sample(_NAMES, 2)
    value = _number(rng)
    # Deliberately include failures hidden under unexecuted branches.
    return rng.choice([
        [["let", a, ["+", value, a]]],
        [["print", a], ["let", a, value]],
        [["let", a, value], ["let", a, 0]],
        [["let", a, value], ["set", b, a]],
        [["repeat", 0, [["let", a, value]]]],
        [["if", 1, [], [["print", ["neg", ["*", value, b]]]]]],
        [["let", a, value], ["repeat", b, [["print", a]]]],
        [["let", a, value], ["if", b, [], [["set", a, 1]]]],
    ])


def _trees(lesson, rng):
    if lesson == 15:
        broken = rng.randrange(2)
        tree = _bad_names(rng) if broken else _program(rng)
        return _json(tree), "ERROR NAME" if broken else "OK"
    if lesson == 17:
        tree = _expr(rng, 5)
        return _json(tree), _lines(_emit(tree))
    if lesson == 18:
        tree = _flat(rng) if rng.randrange(16) else []
    elif lesson == 19:
        tree = _blocks(rng, 2, False)
    else:
        tree = _program(rng)
    return _json(tree), _lines(_listing(tree))


def _fold(tree):
    if not isinstance(tree, list):
        return tree
    children = [_fold(child) for child in tree[1:]]
    if all(isinstance(x, int) for x in children):
        value = int(_OP[tree[0]](*children))
        if abs(value) <= _LIMIT:
            return value
    return [tree[0], *children]


def _constants(rng):
    tree = _expr(rng, 4, signed=True)
    if rng.randrange(3) == 0:
        # Keeping a failing subtree intact matters even under multiplication by zero.
        sign = rng.choice((-1, 1))
        child = ["+", sign * _LIMIT, ["neg", -sign * rng.randrange(500)]]
        tree = [rng.choice(_BINARY), ["*", child, 0], tree]
    return _json(tree), _json(_fold(tree))


def _execute(body):
    """Evaluate the small, bounded source trees directly, without running bytecode."""
    memory, output = {}, []

    def value(tree):
        if isinstance(tree, int):
            return tree
        if isinstance(tree, str):
            return memory[tree]
        args = [value(child) for child in tree[1:]]
        result = int(_OP[tree[0]](*args))
        if abs(result) > _LIMIT:
            raise ValueError("ERROR RANGE")
        return result

    def walk(statements):
        for tag, first, *rest in statements:
            if tag in ("let", "set"):
                memory[first] = value(rest[0])
            elif tag == "print":
                output.append(value(first))
            elif tag == "if":
                walk(rest[0] if value(first) else rest[1])
            else:
                count = value(first)
                if not 0 <= count <= 1000:
                    raise ValueError("ERROR COUNT")
                if rest[0]:
                    for _ in range(count):
                        walk(rest[0])

    try:
        walk(body)
        return _lines(output)
    except ValueError as error:
        return str(error)


def _at_limit(rng):
    """Place HALT, ADD or COUNT on the final allowed step or one step later."""
    # An empty loop with a literal count k costs 5 + 7*k instructions.
    # Two loops adding to 1426 use 9992 steps. An extra NEG moves the last
    # instruction under test from step 10000 to step 10001.
    n = rng.randint(426, 1000)
    body = [["repeat", n, []], ["repeat", 1426 - n, []]]
    action = rng.choice(("HALT", "ADD", "COUNT"))
    late = rng.randrange(2)
    x = rng.randint(1, 999)
    if action == "HALT":
        first = ["neg", ["neg", x]] if late else ["neg", x]
        body += [["print", first], ["print", ["+", x, n]]]
        answer = _lines([-x, x + n])
    elif action == "ADD":
        body += [["print", ["neg", x] if late else x], ["print", ["neg", x]],
                 ["print", ["+", _LIMIT, x]]]
        answer = "ERROR RANGE"
    else:
        first = ["neg", ["neg", x]] if late else ["neg", x]
        body += [["print", first], ["print", ["neg", x]], ["repeat", 1000 + x, []]]
        answer = "ERROR COUNT"
    return body, "ERROR STEPS" if late else answer


def _stack_trace(rng):
    code, stack, trace = [], [], []
    names = rng.sample(_NAMES, 3)
    memory = {}
    for _ in range(rng.randint(3, 34)):
        # Limit depth to keep traces readable.
        choices = []
        if len(stack) < 5:
            choices.append("PUSH")
            if memory:
                choices.append("LOAD")
        if stack:
            choices += ["PRINT", "STORE", "NEG"]
        if len(stack) >= 2:
            left, right = stack[-2:]
            if abs(left + right) <= _LIMIT:
                choices.append("ADD")
            if abs(left - right) <= _LIMIT:
                choices.append("SUB")
        op = rng.choice(choices)
        if op == "PUSH":
            stack.append(rng.randint(-500, 500))
            op += " " + str(stack[-1])
        elif op == "LOAD":
            name = rng.choice(list(memory))
            stack.append(memory[name])
            op += " " + name
        elif op == "STORE":
            name = rng.choice(names)
            memory[name] = stack.pop()
            op += " " + name
        elif op == "NEG":
            stack[-1] *= -1
        elif op == "PRINT":
            stack.pop()
        else:
            left, right = stack[-2:]
            stack[-2:] = [left + right if op == "ADD" else left - right]
        code.append(op)
        trace.append(_json(stack))
    return _lines(code + ["HALT"]), _lines(trace + [_json(stack)])


def _jumps(rng):
    if rng.randrange(3) == 0:
        # The first subtraction's operand order changes the final branch.
        a = rng.randint(-200, 200)
        b = a + rng.choice((-15, -1, 3, 8))
        c = rng.choice((a - b, b - a, a - b + 1))
        code = [f"PUSH {a}", f"PUSH {b}", "SUB", f"PUSH {c}", "SUB",
                "JZ 8", f"PUSH {a}", "JMP 9", f"PUSH {b}", "HALT"]
        path = list(range(6)) + ([8, 9] if a - b == c else [6, 7, 9])
        budget = rng.choice((100, len(path), len(path) - 1))
        answer = " ".join(map(str, path)) if budget >= len(path) else "ERROR STEPS"
        return _lines([budget] + code), answer

    # Stack successive pairs in reverse order. Each unequal pair makes
    # another trip around the loop. A final equal pair guarantees an exit.
    n = rng.randint(1, 16)
    code = []
    for i in range(n):
        a = rng.randint(-100, 100)
        b = a if i == 0 else a + rng.choice((-3, -1, 1, 2))
        code += [f"PUSH {a}", f"PUSH {b}"]
    head = len(code)
    code += ["SUB", f"JZ {head + 3}", f"JMP {head}"]
    if rng.randrange(6) == 0:
        code += [f"JMP {head + 3}"]
        return _lines([rng.randint(1, 100)] + code), "ERROR STEPS"
    code.append("HALT")
    path = list(range(head)) + [head, head + 1, head + 2] * (n - 1)
    path += [head, head + 1, head + 3]
    budget = rng.choice((1, 100, len(path), len(path) - 1, rng.randint(2, 99)))
    answer = " ".join(map(str, path)) if budget >= len(path) else "ERROR STEPS"
    return _lines([budget] + code), answer


def _contracts(rng):
    # Use balanced prefixes followed by a small graph with known contracts.
    prefix = []
    for _ in range(rng.randint(0, 5)):
        prefix += [f"PUSH {rng.randint(-20, 20)}", f"PUSH {rng.randint(-20, 20)}",
                   "ADD", "PRINT"]
    i = len(prefix)
    a = f"PUSH {rng.randint(-40, 40)}"
    b = f"PUSH {rng.choice((0, rng.randint(1, 40)))}"
    good = [
        [a, "PRINT", "HALT", "ADD", "JMP -1"],
        [b, f"JZ {i}", "HALT"],
        [b, f"JZ {i + 4}", a, f"JMP {i + 5}", b, "PRINT", "HALT"],
        [a, b, "ADD", "PRINT", "JMP 0"],
        [f"JMP {i + 2}", "PRINT", "HALT"],
    ]
    bad = [
        [a, "HALT"],                              # nonempty final stack
        [b, f"JZ {i + 3}", "HALT", "ADD"],      # underflow on one path
        [b, "JZ -1", "HALT"],                    # invalid target
        [b, f"JZ {i + 2}", a, f"JMP {i}"],      # growing cycle
        [a, "ADD", "HALT"],                      # missing the second operand
        [a, "PRINT"],                            # no successor
        [b, f"JZ {i + 3}", a, f"JMP {i + 3}"],  # unequal depths at the join
        [a, f"JZ {i + 3}", "HALT"],             # target one past the end
    ]
    valid = rng.randrange(2)
    return _lines(prefix + rng.choice(good if valid else bad)), "OK" if valid else "ERROR CODE"


def _runtime(rng):
    # Every group computes one result independently. A later failure must
    # suppress earlier output, including the value of a successful COUNT.
    if rng.randrange(6) == 0:
        # A later subtraction would restore the original value. Check the
        # addition where it occurs. The two operations may touch the limit.
        sign = rng.choice((-1, 1))
        amount = sign * rng.randint(1, 8000)
        start = sign * _LIMIT - rng.choice((0, amount))
        code = [f"PUSH {amount}", "PRINT"] + _emit(["-", ["+", start, amount], amount])
        answer = "ERROR RANGE" if abs(start + amount) > _LIMIT else _lines([amount, start])
        return _lines(code + ["PRINT", "HALT"]), answer

    code, output = [], []
    error = None
    for _ in range(rng.randint(1, 5)):
        a, b = rng.randint(-900, 900), rng.randint(-900, 900)
        tag = rng.choice("+-*")
        check = rng.randrange(4) == 0
        mode = rng.randrange(8)
        if mode < 2:
            tag, a = "+", rng.randint(-100, 100)
            b = rng.choice((-1, 0, 999, 1000, 1001)) - a
            check = True
        elif mode == 2:
            a, tag = rng.choice((_LIMIT, -_LIMIT)), rng.choice("+-*")
            b = rng.choice((-2, -1, 0, 1, 2))
        code.extend(_emit([tag, a, b]))
        result = _OP[tag](a, b)
        if abs(result) > _LIMIT:
            error = error or "ERROR RANGE"
        if check:
            code.append("COUNT")
            if not 0 <= result <= 1000:
                error = error or "ERROR COUNT"
        if rng.randrange(4):
            code.append("PRINT")
            output.append(result)
    return _lines(code + ["HALT"]), error or _lines(output)


def _machine(rng):
    mode = rng.randrange(10)
    if mode < 2:
        return _runtime(rng)
    if mode == 2:
        return _lines([f"PUSH {rng.randint(-1000, 1000)}", "PRINT", "JMP 2"]), "ERROR STEPS"
    if mode == 3:
        # Keep an operand beneath the conditional test. Either path pops
        # exactly the test. The nonzero path skips the NEG instruction.
        a, b = rng.randint(-900, 900), rng.choice((0, -1, 1, 12))
        code = [f"PUSH {a}", f"PUSH {b}", "JZ 4", "JMP 5", "NEG", "PRINT", "HALT"]
        return _lines(code), str(a if b else -a)
    if mode <= 5:
        body, answer = _at_limit(rng)
    else:
        body = _program(rng)
        answer = _execute(body)
    return _lines(_listing(body)), answer


def _source_program(lesson, rng):
    if lesson == 30 and rng.randrange(5) == 0:
        body, answer = _at_limit(rng)
        return _source(rng, _tokens(rng, body)), answer

    mode = rng.randrange(16)
    if mode < 6:
        # Earlier stages win even when a prefix would fail at runtime.
        body = _bad_names(rng)
        if rng.randrange(2):
            body = [["print", _number(rng)], ["repeat", 1001, []]] + body
    else:
        body = _program(rng)
    words = _tokens(rng, body)
    if mode in (0, 2, 3):
        words += rng.choice(("print ;", "if 0 { }", "let if = 7 ;", "print 3 < 2 == 0 ;",
                             "repeat 0 { print ; }", "set i == 4 ;", "}")).split()
    if mode < 2:
        words.append(rng.choice(("?", "!", "1000001", "_bad")))
        answer = "ERROR LEX"
    elif mode < 4:
        answer = "ERROR SYNTAX"
    elif lesson == 13:
        # A parser alone accepts syntactically valid unresolved names.
        answer = _json(body)
    elif mode < 6:
        answer = "ERROR NAME"
    elif lesson == 28:
        answer = _lines(_listing(body))
    else:
        answer = _execute(body)
    if lesson in (13, 28) and len(words) > 100:
        return None
    return _source(rng, words), answer


def _case(lesson, rng):
    if lesson in (1, 27):
        return _location(rng, lesson == 27)
    if lesson <= 5:
        return _scanner(lesson, rng)
    if lesson == 6:
        return _groups(rng)
    if lesson <= 10:
        return _expressions(lesson, rng)
    if lesson in (11, 12):
        return _statements(lesson, rng)
    if lesson in (13, 28, 30):
        return _source_program(lesson, rng)
    if lesson == 14:
        return _events(rng)
    if lesson == 16:
        return _postfix(rng)
    if lesson <= 20:
        return _trees(lesson, rng)
    if lesson == 21:
        return _stack_trace(rng)
    if lesson == 22:
        return _jumps(rng)
    if lesson == 23:
        return _contracts(rng)
    if lesson == 24:
        return _runtime(rng)
    if lesson == 25:
        return _machine(rng)
    if lesson == 26:
        return _constants(rng)
    body = _program(rng)  # Lesson 29
    return _json(body), _execute(body)


# The other samples use spellings or program shapes the generators never emit.
_SAMPLES = {
    6: "({()}{})",
    7: "- - 007",
    9: "2 + 3 * ( 7 - 4 )",
    12: "repeat 2 { if 0 { } else { print 3 ; } }",
    16: "8 2 3 MUL SUB NEG",
    19: '[["if",1,[["print",4]],[]],["print",8]]',
}


def generate(lesson, seed):
    """Return one (input_text, expected_text) pair with no trailing newlines."""
    if type(lesson) is not int or not 1 <= lesson <= 30:
        raise ValueError("Choose a compiler lesson from 1 through 30.")
    rng = random.Random(seed)
    while True:
        case = _case(lesson, rng)
        if case is None:
            continue
        text, answer = case
        if text == _SAMPLES.get(lesson):
            continue
        if lesson in (10, 13, 28, 30) and len(text) > 512:
            continue
        if lesson == 12 and len(text.split()) > 100:
            continue
        if lesson == 19 and answer.count("PUSH ") > 40:
            continue
        return text, answer
