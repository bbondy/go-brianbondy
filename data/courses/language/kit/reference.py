"""Sprig components in lesson order. Each function stands alone."""


def position(source, offset):
    line, column = 1, 1
    for ch in source[:offset]:
        if ch == "\n":
            line, column = line + 1, 1
        else:
            column += 1
    return [line, column]


def identifier(word):
    return bool(word) and word[0].islower() and all(
        ch.islower() or ch.isdigit() or ch == "_" for ch in word
    )


def longest(source, offset, marks):
    matches = [m for m in marks if source.startswith(m, offset)]
    return max(matches, key=len, default="")


def category(word):
    if word in {"let", "in", "if", "then", "else", "fn", "rec", "true", "false"}:
        return word
    if word.isdigit():
        return "num"
    if word[0].islower():
        return "id"
    return word


def scan(source):
    tokens = []
    i = 0
    while i < len(source):
        start = i
        c = source[i]
        i += 1
        if c.isspace():
            continue
        if c.islower():
            while i < len(source) and (source[i].islower() or
                                       source[i].isdigit() or source[i] == "_"):
                i += 1
        elif c.isdigit():
            while i < len(source) and source[i].isdigit():
                i += 1
        elif source.startswith("=>", start):
            i += 1
        elif c not in "=+-*<()":
            return ["error", start]
        tokens.append([source[start:i], start])
    return tokens


def derive(start, steps):
    form = [start]
    for left, right in steps:
        for i, symbol in enumerate(form):
            if symbol.isupper():
                if symbol != left:
                    return None
                form[i:i + 1] = right
                break
        else:
            return None
    return form


def leaves(tree):
    if isinstance(tree, str):
        return [tree]
    result = []
    for child in tree[1:]:
        result.extend(leaves(child))
    return result


def shapes(n):
    counts = [0, 1]
    for size in range(2, n + 1):
        counts.append(sum(counts[k] * counts[size - k] for k in range(1, size)))
    return counts[n]


def nullable(rules):
    empty = set()
    while True:
        before = len(empty)
        for left, right in rules:
            if all(symbol in empty for symbol in right):
                empty.add(left)
        if len(empty) == before:
            return sorted(empty)


def first(rules, empty):
    starts = {left: set() for left, _ in rules}
    changed = True
    while changed:
        changed = False
        for left, right in rules:
            before = len(starts[left])
            for symbol in right:
                starts[left].update(starts.get(symbol, {symbol}))
                if symbol not in empty:
                    break
            if len(starts[left]) > before:
                changed = True
    return {name: sorted(starts[name]) for name in sorted(starts)}


def follow(start, rules, empty, starts):
    after = {name: set() for name in starts}
    after[start].add("$")
    changed = True
    while changed:
        changed = False
        for left, right in rules:
            trailer = after[left].copy()
            for symbol in reversed(right):
                if symbol not in starts:
                    trailer = {symbol}
                    continue
                before = len(after[symbol])
                after[symbol].update(trailer)
                if len(after[symbol]) > before:
                    changed = True
                if symbol not in empty:
                    trailer.clear()
                trailer.update(starts[symbol])
    return {name: sorted(after[name]) for name in sorted(after)}


def predict(right, empty, starts, after):
    choices = set()
    for symbol in right:
        choices.update(starts.get(symbol, [symbol]))
        if symbol not in empty:
            break
    else:
        choices.update(after)
    return sorted(choices)


def conflicts(rows):
    seen = set()
    clashes = set()
    for left, lookaheads in rows:
        for token in lookaheads:
            key = (left, token)
            if key in seen:
                clashes.add(key)
            seen.add(key)
    return [list(pair) for pair in sorted(clashes)]


def step(stack, look, table):
    top = stack[-1]
    if top == "$":
        return ["accept", []] if look == "$" else None
    if not top.isupper():
        return ["read", stack[:-1]] if top == look else None
    for left, token, right in table:
        if left == top and token == look:
            return ["expand", stack[:-1] + right[::-1]]
    return None


def recognize(start, tokens, table):
    entries = {(a, t): rhs for a, t, rhs in table}
    stack = [start]
    index = 0
    stream = tokens + ["$"]
    while stack:
        symbol = stack.pop()
        if symbol.isupper():
            rhs = entries.get((symbol, stream[index]))
            if rhs is None:
                return index
            stack.extend(reversed(rhs))
        elif symbol == stream[index]:
            index += 1
        else:
            return index
    return -1 if index == len(tokens) else index


def calls(base, args):
    result = base
    for arg in args:
        result = ["call", result, arg]
    return result


def products(items):
    result = [items[0]]
    for i in range(1, len(items), 2):
        op, right = items[i:i + 2]
        if op == "*":
            result[-1] = ["bin", op, result[-1], right]
        else:
            result.extend([op, right])
    return result


def fold(items):
    tree = items[0]
    for i in range(1, len(items), 2):
        tree = ["bin", items[i], tree, items[i + 1]]
    return tree


def compact(parts):
    head = parts[0]
    if head == "let":
        return ["let", parts[1], parts[3], parts[5]]
    if head == "if":
        return ["if", parts[1], parts[3], parts[5]]
    if head == "fn":
        return ["fn", parts[1], parts[3]]
    if head == "rec":
        return ["rec", parts[1], parts[2], parts[4], parts[6]]
    if head == "(":
        return parts[1]
    if head in ("true", "false"):
        return ["bool", head == "true"]
    if head.isdigit():
        return ["num", int(head)]
    return ["name", head]


def primitive(op, a, b):
    if type(a) is not int or type(b) is not int:
        return "type"
    if op == "+":
        return a + b
    if op == "-":
        return a - b
    if op == "*":
        return a * b
    return a < b


def lookup(env, name):
    for key, value in reversed(env):
        if key == name:
            return value
    return "unbound"


def extend(env, bindings):
    result = env.copy()
    for name, value in bindings:
        result = [pair for pair in result if pair[0] != name]
        result.append([name, value])
    return result


def free(tree):
    def walk(node):
        tag = node[0]
        if tag == "name":
            return {node[1]}
        if tag in ("num", "bool"):
            return set()
        if tag == "let":
            return walk(node[2]) | (walk(node[3]) - {node[1]})
        if tag == "fn":
            return walk(node[2]) - {node[1]}
        if tag == "rec":
            body = walk(node[3]) - {node[1], node[2]}
            return body | (walk(node[4]) - {node[1]})
        children = node[2:] if tag == "bin" else node[1:]
        return set().union(*(walk(child) for child in children))

    return sorted(walk(tree))


def select(condition, yes, no):
    if type(condition) is not bool:
        return "type"
    return yes if condition else no


def local(tree, env):
    def visit(node, scope):
        tag, *args = node
        if tag in ("num", "bool"):
            return args[0]
        if tag == "name":
            if args[0] not in scope:
                raise ValueError("unbound")
            return scope[args[0]]
        if tag == "let":
            name, value, body = args
            result = visit(value, scope)
            return visit(body, {**scope, name: result})
        if tag == "if":
            condition = visit(args[0], scope)
            if type(condition) is not bool:
                raise ValueError("type")
            return visit(args[1] if condition else args[2], scope)
        op, left, right = args
        a = visit(left, scope)
        b = visit(right, scope)
        if type(a) is not int or type(b) is not int:
            raise ValueError("type")
        return {"+": a + b, "-": a - b, "*": a * b, "<": a < b}[op]

    try:
        return visit(tree, dict(env))
    except ValueError as error:
        return str(error)


def capture(env, names):
    wanted = set(names)
    saved = []
    for name, value in reversed(env):
        if name in wanted:
            saved.append([name, value])
            wanted.remove(name)
    return saved[::-1]


def activate(saved, parameter, argument):
    return [pair for pair in saved if pair[0] != parameter] + [[parameter, argument]]


def recursive(name, parameter, body, saved):
    if name == parameter:
        return "duplicate"
    return ["closure", parameter, body, [p for p in saved if p[0] not in (name, parameter)], name]


def budget(limit, costs):
    for index, cost in enumerate(costs):
        if cost > limit:
            return ["stop", index, limit]
        limit -= cost
    return ["ok", limit]


def interpret(tree, fuel):
    def visit(node, scope):
        nonlocal fuel
        if fuel == 0:
            raise ValueError("fuel")
        fuel -= 1
        tag, *args = node
        if tag in ("num", "bool"):
            return args[0]
        if tag == "name":
            if args[0] not in scope:
                raise ValueError("unbound")
            return scope[args[0]]
        if tag == "let":
            name, value, body = args
            value = visit(value, scope)
            return visit(body, {**scope, name: value})
        if tag == "if":
            test = visit(args[0], scope)
            if type(test) is not bool:
                raise ValueError("type")
            return visit(args[1] if test else args[2], scope)
        if tag == "bin":
            op, left, right = args
            a = visit(left, scope)
            b = visit(right, scope)
            if type(a) is not int or type(b) is not int:
                raise ValueError("type")
            return {"+": a + b, "-": a - b, "*": a * b, "<": a < b}[op]
        if tag == "fn":
            return (args[0], args[1], scope, None)
        if tag == "rec":
            name, param, body, use = args
            if name == param:
                raise ValueError("duplicate")
            fn = (param, body, scope, name)
            return visit(use, {**scope, name: fn})
        fn = visit(args[0], scope)
        value = visit(args[1], scope)
        if not isinstance(fn, tuple):
            raise ValueError("type")
        param, body, saved, name = fn
        frame = saved.copy()
        if name is not None:
            frame[name] = fn
        frame[param] = value
        return visit(body, frame)

    try:
        value = visit(tree, {})
        return "function" if isinstance(value, tuple) else value
    except ValueError as error:
        return str(error)
