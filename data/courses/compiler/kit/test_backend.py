"""Run the backend workshop without needing a finished Chalk or Lumen-8 kit."""
import argparse
from pathlib import Path
import sys

from build_l8 import build


def trace(source):
    """Small teaching model of the workshop's subset. Each WAIT yields an image."""
    code, labels = [], {}
    for row in source.splitlines():
        line = row.split("#")[0].strip()
        if ":" in line:
            name, line = line.split(":", 1)
            if not name.isidentifier() or name in labels:
                raise ValueError(f"Invalid or repeated label {name}")
            labels[name] = len(code)
        if line.strip():
            code.append(line.split())
    if len(code) > 128:
        raise ValueError("Cartridge too large")
    ram = bytearray(256)
    stack = []
    a = x = carry = pc = 0
    for _ in range(100000):
        if not 0 <= pc < len(code):
            raise ValueError(f"Invalid fetch at word {pc}")
        row = code[pc]
        pc = (pc + 1) % 128
        op = row[0].upper()
        if op in ("JMP", "JZ", "JNZ", "JC", "CALL"):
            if len(row) != 2 or row[1] not in labels:
                raise ValueError(f"Expected a label in {row}")
            target = labels[row[1]]
            if op == "CALL":
                if len(stack) == 8:
                    raise ValueError("Return stack is full")
                stack.append(pc)
            if op in ("JMP", "CALL") or (op == "JC" and carry) or (op == "JZ" and not a) or (op == "JNZ" and a):
                pc = target
        elif op in ("LDI", "LDX", "LDA", "STA", "ADDM", "ADD", "SUB", "XOR"):
            if len(row) != 2:
                raise ValueError(f"Expected one operand in {row}")
            k = int(row[1], 16 if row[1].lower().startswith("0x") else 10)
            if not 0 <= k < 256:
                raise ValueError(f"Operand outside 0–255 in {row}")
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
        elif len(row) != 1:
            raise ValueError(f"Unexpected operands in {row}")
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
        else:
            raise ValueError(f"Outside the workshop instruction subset: {op}")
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
