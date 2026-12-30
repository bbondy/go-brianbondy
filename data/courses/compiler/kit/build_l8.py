"""Translate a canonical .code listing from the Chalk compiler into Lumen-8."""
import argparse
from pathlib import Path
import re
import sys


BINARY = {
    "ADD": lambda a, b: a + b, "SUB": lambda a, b: a - b,
    "MUL": lambda a, b: a * b, "EQ": lambda a, b: int(a == b),
    "LT": lambda a, b: int(a < b),
}
POPS = {"STORE", "PRINT", "JZ"}
PUSHES = {"PUSH", "LOAD"}


def read(text):
    """Accept canonical listings with no printed line numbers."""
    code = []
    for i, row in enumerate(text.splitlines()):
        fields = row.split()
        if not fields:
            raise ValueError(f"Empty instruction at index {i}")
        op = fields[0]
        pattern = None
        if op in ("PUSH", "JMP", "JZ"):
            pattern = r"0|[1-9][0-9]*"
        elif op in ("LOAD", "STORE"):
            pattern = r"[a-z][a-z0-9_]*|\$[0-9]+"
        elif op not in BINARY and op not in ("PRINT", "NEG", "COUNT", "HALT"):
            raise ValueError(f"Unknown opcode at index {i}")
        if len(fields) != (2 if pattern else 1) or pattern and not re.fullmatch(pattern, fields[1]):
            raise ValueError(f"Bad operand at index {i}")
        arg = fields[1] if pattern else None
        if op == "PUSH" and int(arg) > 255:
            raise ValueError(f"Literal at index {i} needs more than a byte")
        code.append((op, arg))
    if not code or code[-1][0] != "HALT" or any(op == "HALT" for op, _ in code[:-1]):
        raise ValueError("Expect a single final HALT")
    return code


def layout(code):
    variables = dict.fromkeys(arg for op, arg in code if op == "STORE")
    variables = {key: i for i, key in enumerate(variables)}
    depths = []
    depth = 0
    for i, (op, arg) in enumerate(code):
        depths.append(depth)
        need = 2 if op in BINARY else int(op in POPS or op in ("NEG", "COUNT"))
        if depth < need:
            raise ValueError(f"Stack underflow at index {i}")
        if op == "LOAD" and arg not in variables:
            raise ValueError(f"Unknown variable {arg}")
        if op in PUSHES:
            depth += 1
        elif op in POPS or op in BINARY:
            depth -= 1
        if depth + len(variables) > 240:
            raise ValueError("Stack overlaps the display")
    if depth:
        raise ValueError("HALT must have an empty stack")
    for i, (op, arg) in enumerate(code):
        if op in ("JMP", "JZ") and (int(arg) >= len(code) or depths[int(arg)] != depths[i+1]):
            raise ValueError(f"Bad destination or inconsistent stack height at index {i}")
    return variables, depths


def preflight(code):
    """A successful run must stay within one byte at each Chalk step."""
    pc, stack, memory, output = 0, [], {}, []
    for _ in range(10000):
        op, arg = code[pc]
        target = pc + 1
        if op == "HALT":
            return output
        if op == "PUSH":
            stack.append(int(arg))
        elif op == "LOAD":
            if arg not in memory:
                raise ValueError(f"Uninitialized {arg} at index {pc}")
            stack.append(memory[arg])
        elif op == "STORE":
            memory[arg] = stack.pop()
        elif op == "NEG":
            stack[-1] = -stack[-1]
        elif op in BINARY:
            right = stack.pop()
            stack[-1] = BINARY[op](stack[-1], right)
        elif op == "PRINT":
            output.append(stack.pop())
        elif op == "JMP" or (op == "JZ" and stack.pop() == 0):
            target = int(arg)
        # COUNT leaves a valid byte unchanged.
        if stack and not 0 <= stack[-1] <= 255:
            raise ValueError(f"Value {stack[-1]} at index {pc} does not fit in a byte")
        pc = target
    raise ValueError("Chalk program exceeds 10000 steps")


def display():
    lines = ["draw:", "TAX"]
    for address in range(240, 254, 2):
        lines.extend([f"LDA {address+2}", f"STA {address}"])
    return lines + ["TXA", "STA 254", "WAIT", "RET"]


def build(text, lower):
    code = read(text)
    variables, depths = layout(code)
    expected = preflight(code)
    lines = []
    for i, (op, arg) in enumerate(code):
        lines.append(f"b{i}: # {op} {arg or ''}   depth {depths[i]}")
        lines.extend(lower(op, arg, i, variables, len(variables) + depths[i]))
    if ("PRINT", None) in code:
        lines.extend(display())
    words = sum(bool(row.split("#")[0].split(":")[-1].strip()) for row in lines)
    if words > 128:
        raise ValueError(f"Generated {words} instructions. Only 128 fit")
    return "\n".join(lines), expected


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("listing", type=Path)
    parser.add_argument("--answer", action="store_true", help="use the reference backend")
    args = parser.parse_args()
    if args.answer:
        from backend_answer import lower
    else:
        from backend import lower
    try:
        assembly, _ = build(args.listing.read_text(encoding="utf-8"), lower)
        print(assembly)
    except (OSError, ValueError, NotImplementedError) as error:
        sys.exit(str(error))


if __name__ == "__main__":
    main()
