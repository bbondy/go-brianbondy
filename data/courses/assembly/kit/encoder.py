"""Your RV32I word encoder. Work through ENCODING.md in order.

Each function receives validated operands after expanding shorthand.
Return one unsigned 32-bit integer, except for image, which returns bytes.
Run python3 words.py check 1 after your first change.
"""


def bits(number, low, width):
    """Extract width bits starting at low. For example, bits(0x6a, 4, 4) is 6."""
    return (number >> low) & ((1 << width) - 1)


def r(spec, rd, rs1, rs2):
    # Use spec.high, spec.funct3 and spec.opcode alongside the three registers.
    raise NotImplementedError("Stage 1. Add the R layout to encoder.py.")


def i(spec, rd, rs1, immediate):
    # spec.shift is true for immediate shifts only. Those use spec.high.
    raise NotImplementedError("Stage 2. Encode I, including shifts and loads.")


def s(spec, rs2, rs1, offset):
    # A store names its data register before its base register.
    raise NotImplementedError("Stage 3. Split the store offset.")


def u(spec, rd, upper):
    # upper is already the 20-bit operand written in the assembly.
    raise NotImplementedError("Stage 4. Encode the upper field.")


def b(spec, pc, rs1, rs2, target):
    # Both addresses are byte addresses. The driver checked alignment and range.
    raise NotImplementedError("Stage 5. Place the branch distance.")


def j(spec, pc, rd, target):
    # This is JAL. JALR uses your I encoder.
    raise NotImplementedError("Stage 6. Place the jump distance.")


def image(words):
    # Return a single bytes object, preserving instruction order.
    raise NotImplementedError("Stage 7. Turn the words into a byte sequence.")
