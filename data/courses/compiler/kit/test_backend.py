"""Run the backend workshop without needing a finished Chalk or Lumen-8 kit."""
import argparse
from pathlib import Path
import re
import sys

from build_l8 import build


BRANCHES = {"JMP", "JZ", "JNZ", "JC", "CALL"}
WITH_BYTE = {"LDI", "LDX", "LDA", "STA", "ADDM", "ADD", "SUB", "XOR"}
NO_OPERAND = {"TAX", "TXA", "RET", "STOP", "WAIT"}


def assemble(source):
    """Check the workshop subset, including instructions on untaken paths."""
    rows, labels = [], {}
    for number, row in enumerate(source.splitlines(), 1):
        line = row.split("#")[0].strip()
        if ":" in line:
            name, line = line.split(":", 1)
            if not re.fullmatch(r"[A-Za-z_][A-Za-z_0-9]*", name) or name in labels:
                raise ValueError(f"Line {number} has an invalid or repeated label {name}")
            labels[name] = len(rows)
        if line.strip():
            rows.append((number, line.split()))
    if not 1 <= len(rows) <= 128:
        raise ValueError("Use 1 to 128 instructions")

    code = []
    for number, fields in rows:
        op = fields[0].upper()
        if op not in BRANCHES and op not in WITH_BYTE and op not in NO_OPERAND:
            raise ValueError(f"Line {number} uses {op} outside the workshop instruction subset")
        if len(fields) != (1 if op in NO_OPERAND else 2):
            raise ValueError(f"Line {number} has the wrong operand count for {op}")
        value = None
        if op in BRANCHES:
            # This model uses word indices, while the console stores byte addresses.
            value = labels.get(fields[1])
            if value is None or value >= len(rows):
                raise ValueError(f"Line {number} needs a label pointing to an instruction")
        elif op in WITH_BYTE:
            token = fields[1]
            if re.fullmatch(r"[0-9]+", token):
                value = int(token, 10)
            elif re.fullmatch(r"0[xX][0-9a-fA-F]+", token):
                value = int(token, 16)
            else:
                raise ValueError(f"Line {number} needs an unsigned decimal or 0x hex operand")
            if value > 255:
                raise ValueError(f"Line {number} needs a byte from 0 to 255")
        code.append((op, value))
    return code


def trace(source):
    """Small teaching model of the workshop's subset. Each WAIT yields an image."""
    code = assemble(source)
    ram = bytearray(256)
    stack = []
    a = x = carry = pc = 0
    for _ in range(100000):
        if not 0 <= pc < len(code):
            raise ValueError(f"Invalid fetch at word {pc}")
        op, k = code[pc]
        pc = (pc + 1) % 128
        if op in BRANCHES:
            if op == "CALL":
                if len(stack) == 8:
                    raise ValueError("Return stack is full")
                stack.append(pc)
            if op in ("JMP", "CALL") or (op == "JC" and carry) or (op == "JZ" and not a) or (op == "JNZ" and a):
                pc = k
        elif op in WITH_BYTE:
            if op == "LDI":
                a = k
            elif op == "LDX":
                x = k
            elif op == "LDA":
                a = ram[k]
            elif op == "STA":
                ram[k] = a
            elif op == "XOR":
                a ^= k
            elif op == "SUB":
                a, carry = (a - k) % 256, int(a >= k)
            else:
                carry, a = divmod(a + (ram[k] if op == "ADDM" else k), 256)
        elif op == "TAX":
            x = a
        elif op == "TXA":
            a = x
        elif op == "RET":
            if not stack:
                raise ValueError("Return stack is empty")
            pc = stack.pop()
        elif op == "STOP":
            return
        elif op == "WAIT":
            yield list(ram[240:])
    raise ValueError("Exceeded 100000 CPU steps on a small example")


def examples():
    yield 1, "HALT", []
    yield 1, "PUSH 165\nPRINT\nHALT", [165]
    yield 1, "PUSH 0\nPRINT\nPUSH 255\nPRINT\nHALT", [0, 255]
    yield 1, "".join(f"PUSH {n}\nPRINT\n" for n in range(10)) + "HALT", list(range(10))
    yield 2, "PUSH 0\nNEG\nPRINT\nHALT", [0]
    yield 2, "PUSH 10\nPUSH 7\nPUSH 4\nADD\nADD\nPRINT\nHALT", [21]
    yield 2, "PUSH 255\nPUSH 255\nSUB\nPRINT\nHALT", [0]
    yield 2, "PUSH 8\nSTORE x\nLOAD x\nPUSH 3\nSUB\nSTORE y\nLOAD y\nPRINT\nLOAD x\nPRINT\nHALT", [5, 8]
    for test in [0, 1, 255]:
        yield 3, f"PUSH {test}\nJZ 5\nPUSH 2\nPRINT\nJMP 7\nPUSH 7\nPRINT\nHALT", [2 if test else 7]
    for n in [0, 1, 12]:
        yield 3, (f"PUSH {n}\nCOUNT\nSTORE $0\nLOAD $0\nJZ 12\nLOAD $0\nPRINT\n"
                  "LOAD $0\nPUSH 1\nSUB\nSTORE $0\nJMP 3\nHALT"), list(range(n, 0, -1))
    for x in (0, 1, 127, 128, 255):
        for y in (0, 1, 127, 128, 255):
            pair = f"PUSH {x}\nPUSH {y}\n"
            yield 4, pair + "LT\nPRINT\n" + pair + "EQ\nPRINT\nHALT", [int(x < y), int(x == y)]
    for x, y in ((0, 255), (255, 0), (1, 255), (15, 17), (16, 3), (4, 9)):
        yield 5, f"PUSH {x}\nPUSH {y}\nMUL\nPRINT\nHALT", [x * y]
    yield 5, Path(__file__).with_name("programs").joinpath("price.code").read_text(), [39]


def test(lower, through):
    passed = 0
    for stage, text, expected in examples():
        if stage > through:
            continue
        source, predicted = build(text, lower)
        if predicted != expected:
            raise AssertionError("The test fixture disagrees with Chalk")
        screen = [0] * 16
        frames = iter(trace(source))
        for i, value in enumerate(expected, 1):
            screen = screen[2:] + [value, 0]
            actual = next(frames, None)
            if actual != screen:
                raise ValueError(f"Case {passed+1}, frame {i}\n{text}\nExpected {screen}\nReceived {actual}")
        if next(frames, None) is not None:
            raise ValueError(f"Unexpected extra output for\n{text}")
        passed += 1
    print(f"Passed {passed} cartridges through milestone {through}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("through", nargs="?", type=int, default=5, choices=range(1, 6))
    parser.add_argument("--answer", action="store_true")
    args = parser.parse_args()
    if args.answer:
        from backend_answer import lower
    else:
        from backend import lower
    try:
        test(lower, args.through)
    except (ValueError, NotImplementedError) as error:
        sys.exit(str(error))
