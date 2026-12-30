"""Two passes over Lumen-8 source. All operands are decimal, 0x hex, or labels."""
from pathlib import Path
import re
import sys

# mnemonic: (opcode, needs operand)
OPS = {
    "STOP": (0, False), "LDI": (1, True), "LDX": (2, True),
    "LDA": (3, True), "STA": (4, True), "LDA_X": (5, True),
    "STA_X": (6, True), "TAX": (7, False), "TXA": (8, False),
    "ADD": (16, True), "SUB": (17, True), "XOR": (18, True),
    "AND": (19, True), "OR": (20, True), "SHL": (21, False),
    "SHR": (22, False), "ADDM": (23, True),
    "JMP": (32, True), "JZ": (33, True), "JNZ": (34, True),
    "JC": (35, True), "CALL": (36, True), "RET": (37, False),
    "KEY": (48, False), "WAIT": (49, False), "PLOT": (50, False),
    "CLEAR": (51, False)
}


def assemble(text):
    labels, instructions = {}, []
    for line_no, row in enumerate(text.splitlines(), 1):
        row = row.split("#")[0].strip()
        if ":" in row:
            name, row = row.split(":", 1)
            if not re.fullmatch(r"[A-Za-z_][A-Za-z_0-9]*", name) or name in labels:
                raise ValueError(f"Line {line_no} has an invalid or repeated label")
            labels[name] = 2 * len(instructions)
        if row.strip():
            instructions.append((line_no, row.split()))
    if not 1 <= len(instructions) <= 128:
        raise ValueError("Use 1 to 128 instructions")
    words = []
    for line_no, fields in instructions:
        op = fields[0].upper()
        if op not in OPS or len(fields) != 1 + OPS[op][1]:
            raise ValueError(f"Line {line_no} has an unknown mnemonic or wrong operand count")
        arg = 0
        if len(fields) == 2:
            data = fields[1]
            if data in labels:
                arg = labels[data]
            elif re.fullmatch(r"[0-9]+", data):
                arg = int(data, 10)
            elif re.fullmatch(r"0[xX][a-fA-F0-9]+", data):
                arg = int(data, 16)
            else:
                raise ValueError(f"Line {line_no} has an unknown label or number")
            if not 0 <= arg <= 255:
                raise ValueError(f"Operand on line {line_no} does not fit in a byte")
            if op in ("JMP", "JZ", "JNZ", "JC", "CALL") and (arg % 2 or arg >= 2 * len(instructions)):
                raise ValueError(f"Line {line_no} points outside the program or between instructions")
        words.append(f"{OPS[op][0]:02X}{arg:02X}")
    return " ".join(words)


if __name__ == "__main__":
    print(assemble(Path(sys.argv[1]).read_text(encoding="utf-8")))
