#!/usr/bin/env python3
"""Inspect the course's RV32I words. Read ENCODING.md for the workshop."""
import argparse
from pathlib import Path
import re
import sys
from typing import NamedTuple

import runner


class Spec(NamedTuple):
    layout: str
    opcode: int
    funct3: int = 0
    high: int = 0
    shift: bool = False


# In each row, a name's index is its three-bit function number.
# A dash leaves that function number unused in this family.
SPECS = {}
for layout, opcode, names in [
    ("R", 0x33, "add sll slt sltu xor srl or and"),
    ("I", 0x13, "addi - slti sltiu xori - ori andi"),
    ("I", 0x03, "lb lh lw - lbu lhu"),
    ("S", 0x23, "sb sh sw"),
    ("B", 0x63, "beq bne - - blt bge bltu bgeu"),
]:
    for funct3, name in enumerate(names.split()):
        if name != "-":
            SPECS[name] = Spec(layout, opcode, funct3)
SPECS.update({
    "sub": Spec("R", 0x33, 0, 32),
    "sra": Spec("R", 0x33, 5, 32),
    "slli": Spec("I", 0x13, 1, 0, True),
    "srli": Spec("I", 0x13, 5, 0, True),
    "srai": Spec("I", 0x13, 5, 32, True),
    "jalr": Spec("I", 0x67),
    "lui": Spec("U", 0x37),
    "auipc": Spec("U", 0x17),
    "jal": Spec("J", 0x6f),
    "ecall": Spec("SYSTEM", 0x73),
})


def encode(encoder, pc, instruction):
    """Dispatch an instruction already parsed by runner.assemble."""
    op, *args = instruction
    spec = SPECS[op]
    if spec.layout == "SYSTEM":
        return spec.opcode
    if spec.layout in ("B", "J"):
        distance = args[-1] - pc
        limit = 4096 if spec.layout == "B" else 1048576
        if distance % 2 or not -limit <= distance < limit:
            raise ValueError(f"{op} cannot encode byte distance {distance}")
        if args[-1] % 4:
            raise ValueError("The course uses four-byte instruction alignment")
        args.insert(0, pc)
    function = getattr(encoder, spec.layout.lower())
    word = function(spec, *args)
    if type(word) is not int or not 0 <= word < (1 << 32):
        raise ValueError(f"PC {pc} ({op}) must return an integer from 0 to 0xffffffff")
    return word


def encode_all(encoder, program):
    return [encode(encoder, runner.BASE + 4 * i, ins)
            for i, (_, ins) in enumerate(program)]


def describe(instruction, line):
    """Show the expanded operands while keeping the learner's target labels."""
    op, *args = instruction
    form = runner.FORMATS[op]
    if form == "ra":
        value, base, offset = args
        return f"{op} {runner.NAMES[value]}, {offset}({runner.NAMES[base]})"
    operands = []
    for kind, value in zip(form, args):
        if kind == "l":
            operands.append(line.split("#")[0].split(",")[-1].split()[-1])
        elif kind == "r":
            operands.append(runner.NAMES[value])
        else:
            operands.append(str(value))
    return (op + " " + ", ".join(operands)).strip()


def make_image(encoder, words):
    data = encoder.image(words)
    if not isinstance(data, bytes) or len(data) != 4 * len(words):
        raise ValueError(f"image must return exactly {4 * len(words)} bytes")
    return data


def compare(got, expected):
    """Locate the first mismatching byte, counting addresses from the code base."""
    for i, (a, b) in enumerate(zip(got, expected)):
        if a != b:
            pc = runner.BASE + i - i % 4
            raise ValueError(f"At address {runner.BASE+i} (PC {pc}, byte +{i%4}), "
                             f"expected {b:02x} but saw {a:02x}")
    if len(got) != len(expected):
        raise ValueError(f"Expected {len(expected)} bytes but saw {len(got)}")


def read_bytes(path):
    text = path.read_text(encoding="utf-8-sig")
    tokens = text.split()
    for n, token in enumerate(tokens, 1):
        if not re.fullmatch(r"[0-9a-fA-F]{2}", token):
            raise ValueError(f"Byte {n} needs exactly two hex digits. Separate bytes with spaces.")
    return bytes.fromhex(" ".join(tokens))


def check(encoder, through):
    from word_cases import CASES, TRANSFERS
    passed = 0
    for stage, source, expected in CASES:
        if stage > through:
            continue
        program = runner.assemble(source)
        got = encode_all(encoder, program)
        if len(got) != len(expected):
            raise ValueError(f"Unexpected expansion length for {source}")
        for index, (a, b) in enumerate(zip(got, expected)):
            if a != b:
                pc = runner.BASE + 4 * index
                raise ValueError(f"Stage {stage}, PC {pc}\n{source}\n"
                                 f"Expected {b:08x}, received {a:08x}. "
                                 f"Highest differing bit is {(a ^ b).bit_length() - 1}.")
        passed += 1
    # Synthetic symbol addresses exercise fields beyond the 1024-word runner limit.
    for stage, distance, expected in TRANSFERS:
        if stage > through:
            continue
        pc = 0x200000
        ins = ("beq", 5, 6, pc + distance) if stage == 5 else ("jal", 1, pc + distance)
        word = encode(encoder, pc, ins)
        if word != expected:
            raise ValueError(f"Stage {stage}, {ins[0]} at PC {pc} with byte distance {distance}. "
                             f"Expected {expected:08x}, received {word:08x}.")
        passed += 1
    if through == 7:
        folder = Path(__file__).resolve().parent
        for name in ("tip", "stripe", "parcel", "platform"):
            source = (folder / "examples" / (name + ".s")).read_text(encoding="utf-8")
            words = encode_all(encoder, runner.assemble(source))
            expected = read_bytes(folder / "answers" / (name + ".hex.txt"))
            try:
                compare(make_image(encoder, words), expected)
            except ValueError as error:
                raise ValueError(f"Stage 7, {name}.s. {error}") from None
            passed += 1
    print(f"Passed {passed} checks through stage {through}.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    actions = parser.add_subparsers(dest="command", required=True)
    for command, help_text in [
        ("check", "test your encoder through a stage, default 7"),
        ("show", "list expanded instructions with addresses, words and bytes"),
        ("bytes", "write only the hex byte sequence to standard output"),
        ("verify", "compare a hex byte file against the reference for a source file"),
    ]:
        sub = actions.add_parser(command, help=help_text)
        if command == "check":
            sub.add_argument("stage", nargs="?", type=int, choices=range(1, 8), default=7)
        else:
            sub.add_argument("source", type=Path)
        if command == "verify":
            sub.add_argument("tape", type=Path)
        else:
            sub.add_argument("--answer", action="store_true", help="use the worked implementation")
    args = parser.parse_args()
    if args.command == "verify" or args.answer:
        from answers import encoder
    else:
        import encoder
    if args.command == "check":
        check(encoder, args.stage)
        return
    source = args.source.read_text(encoding="utf-8")
    program = runner.assemble(source)
    words = encode_all(encoder, program)
    data = make_image(encoder, words)
    if args.command == "verify":
        compare(read_bytes(args.tape), data)
        print(f"All {len(data)} bytes match the reference.")
        return
    if args.command == "show":
        print("  PC  Line  Word      Bytes        Expanded instruction")
    lines = source.splitlines()
    for i, (line, instruction) in enumerate(program):
        four = data[4*i:4*i+4].hex(" ")
        if args.command == "bytes":
            print(four)
        else:
            pc = runner.BASE + 4 * i
            text = describe(instruction, lines[line-1])
            print(f"{pc:4}  {line:4}  {words[i]:08x}  {four}  {text}")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, NotImplementedError) as exc:
        sys.exit(str(exc))
