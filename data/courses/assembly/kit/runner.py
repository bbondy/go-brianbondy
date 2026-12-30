#!/usr/bin/env python3
"""Learn Assembly. Run a text program in the course's RV32I teaching machine.

Usage: python3 runner.py [--trace] solution.s
Send signed decimal integers on stdin. Each print emits one integer per line.
The optional trace writes instruction addresses and register changes to stderr.
"""
import argparse
import re
import sys
from pathlib import Path

BASE = 4096
MASK = 0xFFFFFFFF
LIMIT = 100000
NAMES = ("zero ra sp gp tp t0 t1 t2 s0 s1 a0 a1 a2 a3 a4 a5 a6 a7 "
         "s2 s3 s4 s5 s6 s7 s8 s9 s10 s11 t3 t4 t5 t6").split()
REG = {name: i for i, name in enumerate(NAMES)}
REG.update({f"x{i}": i for i in range(32)})
REG["fp"] = 8
BRANCHES = "beq bne blt bge bltu bgeu".split()
WIDTH = dict(lb=1, lbu=1, sb=1, lh=2, lhu=2, sh=2, lw=4, sw=4)
FORMATS = {}
for pattern, names in [
    ("rrr", "add sub slt sltu and or xor sll srl sra"),
    ("rri", "addi slti sltiu andi ori xori"),
    ("rrs", "slli srli srai"),
    ("ru", "lui auipc"),
    ("ra", "lb lbu lh lhu lw sb sh sw jalr"),
    ("rrl", " ".join(BRANCHES)),
    ("rl", "jal"),
    ("", "ecall"),
]:
    FORMATS.update(dict.fromkeys(names.split(), pattern))


def signed(n):
    return ((n + 0x80000000) & MASK) - 0x80000000


def number(token, lo, hi, decimal=False):
    if re.fullmatch(r"[+-]?[0-9]+", token):
        value = int(token, 10)
    elif not decimal and re.fullmatch(r"[+-]?(?:0x[0-9a-fA-F]+|0b[01]+)", token):
        value = int(token, 0)
    else:
        raise ValueError(f"Expected an integer, got {token!r}.")
    if not lo <= value <= hi:
        raise ValueError(f"{token} is outside {lo} to {hi}.")
    return value


def register(token):
    if token not in REG:
        raise ValueError(f"Unknown register {token!r}.")
    return REG[token]


def expand(op, args):
    """Resolve a small set of pseudoinstructions before assigning addresses."""
    if op == "li" and len(args) == 2:
        rd, literal = args
        value = signed(number(literal, -2147483648, MASK))
        low = ((value + 2048) & 4095) - 2048
        if value == low:
            return [("addi", [rd, "zero", str(low)])]
        parts = [("lui", [rd, str(((value - low) & MASK) >> 12)])]
        if low:
            parts.append(("addi", [rd, rd, str(low)]))
        return parts
    if op == "mv" and len(args) == 2:
        return [("addi", [*args, "0"])]
    if op == "j" and len(args) == 1:
        return [("jal", ["zero", *args])]
    if op == "ret" and not args:
        return [("jalr", ["zero", "0(ra)"])]
    if op == "nop" and not args:
        return [("addi", ["zero", "zero", "0"])]
    return [(op, args)]


def decode(op, args, labels):
    if op not in FORMATS:
        raise ValueError(f"Unsupported instruction or syntax {op!r}. See the guide.")
    fmt = FORMATS[op]
    if len(args) != len(fmt):
        raise ValueError(f"{op} expects {len(fmt)} comma-separated operands.")
    values = []
    for kind, token in zip(fmt, args):
        if kind == "r":
            values.append(register(token))
        elif kind == "l":
            if token not in labels:
                raise ValueError(f"Unknown label {token!r}.")
            values.append(labels[token])
        elif kind == "a":
            match = re.fullmatch(r"([^()\s]+)\(([a-z0-9]+)\)", token)
            if not match:
                raise ValueError("Use offset(register), for example 0(t0).")
            values.extend((register(match[2]), number(match[1], -2048, 2047)))
        else:
            bounds = {"i": (-2048, 2047), "s": (0, 31), "u": (0, 1048575)}
            values.append(number(token, *bounds[kind]))
    return (op, *values)


def assemble(source):
    if len(source) > 65536:
        raise ValueError("Keep the source under 65,536 characters.")
    labels, items = {}, []
    try:
        for line, text in enumerate(source.splitlines(), 1):
            text = text.split("#", 1)[0].strip()
            if ":" in text:
                label, text = (part.strip() for part in text.split(":", 1))
                if not re.fullmatch(r"[A-Za-z_][A-Za-z0-9_]*", label):
                    raise ValueError(f"Invalid label {label!r}.")
                if label in labels:
                    raise ValueError(f"Duplicate label {label!r}.")
                labels[label] = BASE + 4 * len(items)
            if text:
                pieces = text.split(None, 1)
                args = [s.strip() for s in pieces[1].split(",")] if len(pieces) == 2 else []
                for op, operands in expand(pieces[0], args):
                    items.append((line, op, operands))
                if len(items) > 1024:
                    raise ValueError("Program exceeds 1,024 expanded instructions.")
        program = []
        for line, op, operands in items:
            ins = decode(op, operands, labels)
            if FORMATS[op].endswith("l") and ins[-1] >= BASE + 4 * len(items):
                raise ValueError("Target label needs an instruction.")
            program.append((line, ins))
    except ValueError as error:
        raise ValueError(f"Line {line}: {error}") from None
    if not program:
        raise ValueError("Enter at least one instruction.")
    return program


def alu(op, a, b):
    if op == "add":
        return a + b
    if op == "sub":
        return a - b
    if op == "slt":
        return int(a < b)
    if op == "sltu":
        return int((a & MASK) < (b & MASK))
    if op == "or":
        return a | b
    if op == "xor":
        return a ^ b
    if op == "and":
        return a & b
    if op == "sll":
        return a << (b & 31)
    if op == "srl":
        return (a & MASK) >> (b & 31)
    if op == "sra":
        return a >> (b & 31)
    raise AssertionError(op)


def execute(program, tokens, trace=False):
    reg = [0] * 32
    reg[2] = BASE
    mem = bytearray(BASE)
    pc = BASE
    for step in range(1, LIMIT + 1):
        if not BASE <= pc < BASE + 4 * len(program):
            raise ValueError(f"PC {pc} has no instruction. Exit with a7 = 10 and ecall.")
        line, (op, *args) = program[(pc - BASE) // 4]
        nxt = pc + 4
        write = None
        note = ""
        try:
            if op == "ecall":
                if reg[17] == 5:
                    token = next(tokens, None)
                    if token is None:
                        raise ValueError("Read past the end of the input.")
                    write = (10, number(token, -2147483648, 2147483647, decimal=True))
                elif reg[17] == 1:
                    yield reg[10]
                    note = f"print {reg[10]}"
                elif reg[17] == 10:
                    if trace:
                        print(f"{step}  PC {pc}  line {line}  ecall  exit", file=sys.stderr)
                    return
                else:
                    raise ValueError("Use service 5 (read), 1 (print) or 10 (exit) in a7.")
            elif op in BRANCHES:
                left, right, target = args
                a, b = reg[left], reg[right]
                if op.endswith("u"):
                    a, b = a & MASK, b & MASK
                if {"beq": a == b, "bne": a != b, "blt": a < b, "bge": a >= b}[op[:3]]:
                    nxt = target
            elif op in ("jal", "jalr"):
                write = (args[0], pc + 4)
                nxt = args[1] if op == "jal" else (reg[args[1]] + args[2]) & 0xFFFFFFFE
                if nxt % 4:
                    raise ValueError(f"Jump target {nxt} must be a multiple of 4.")
            elif op in ("lui", "auipc"):
                write = (args[0], (args[1] << 12) + (pc if op == "auipc" else 0))
            elif op in WIDTH:
                r, base, offset = args
                addr = (reg[base] + offset) & MASK
                width = WIDTH[op]
                if addr + width > BASE:
                    raise ValueError(f"Access at {addr} exceeds data bytes 0 to 4095.")
                if addr % width:
                    raise ValueError(f"Address {addr} must be a multiple of {width}.")
                if op.startswith("s"):
                    data = (reg[r] & MASK).to_bytes(4, "little")[:width]
                    mem[addr:addr + width] = data
                    note = f"mem[{addr}] = {data.hex()}"
                else:
                    data = mem[addr:addr + width]
                    write = (r, int.from_bytes(data, "little", signed=not op.endswith("u")))
            else:
                rd, left, right = args
                if FORMATS[op] == "rrr":
                    write = (rd, alu(op, reg[left], reg[right]))
                else:
                    write = (rd, alu(op[:-1] if op != "sltiu" else "sltu", reg[left], right))
        except ValueError as error:
            raise ValueError(f"Line {line} (PC {pc}): {error}") from None
        if write and write[0]:
            reg[write[0]] = signed(write[1])
            note = f"{NAMES[write[0]]} = {reg[write[0]]}"
        if trace:
            print(f"{step}  PC {pc}  line {line}  {op}  {note}  next {nxt}", file=sys.stderr)
        pc = nxt
    raise ValueError("Stopped after 100,000 instructions. Check your loops.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path, help="RV32I assembly source (.s)")
    parser.add_argument("--trace", action="store_true", help="trace each step on stderr")
    args = parser.parse_args()
    try:
        program = assemble(args.source.read_text(encoding="utf-8"))
        tokens = (token for line in sys.stdin for token in line.split())
        for result in execute(program, tokens, args.trace):
            print(result)
    except (ValueError, OSError) as error:
        sys.exit(str(error))


if __name__ == "__main__":
    main()
