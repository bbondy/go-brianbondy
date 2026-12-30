"""Worked solution for ENCODING.md. Inputs are validated by words.py."""


def bits(number, low, width):
    return (number >> low) & ((1 << width) - 1)


def r(spec, rd, rs1, rs2):
    return (spec.high << 25 | rs2 << 20 | rs1 << 15 |
            spec.funct3 << 12 | rd << 7 | spec.opcode)


def i(spec, rd, rs1, immediate):
    if spec.shift:
        field = spec.high << 5 | immediate
    else:
        field = bits(immediate, 0, 12)
    return field << 20 | rs1 << 15 | spec.funct3 << 12 | rd << 7 | spec.opcode


def s(spec, rs2, rs1, offset):
    upper = bits(offset, 5, 7)
    lower = bits(offset, 0, 5)
    return (upper << 25 | rs2 << 20 | rs1 << 15 |
            spec.funct3 << 12 | lower << 7 | spec.opcode)


def u(spec, rd, upper):
    return upper << 12 | rd << 7 | spec.opcode


def b(spec, pc, rs1, rs2, target):
    distance = target - pc
    # Bit 0 is implied. Different pieces go on either side of the registers.
    upper = bits(distance, 12, 1) << 6 | bits(distance, 5, 6)
    lower = bits(distance, 1, 4) << 1 | bits(distance, 11, 1)
    return (upper << 25 | rs2 << 20 | rs1 << 15 |
            spec.funct3 << 12 | lower << 7 | spec.opcode)


def j(spec, pc, rd, target):
    distance = target - pc
    return (bits(distance, 20, 1) << 31 | bits(distance, 1, 10) << 21 |
            bits(distance, 11, 1) << 20 | bits(distance, 12, 8) << 12 |
            rd << 7 | spec.opcode)


def image(words):
    return b"".join(word.to_bytes(4, "little") for word in words)
