"""Your Chalk → Lumen-8 backend. Read CARTRIDGE.md before editing."""


def lower(op, arg, i, variables, next_slot):
    """Return assembly lines for one instruction at bytecode index i.

    arg is the operand as text, or None. variables maps names to RAM addresses.
    next_slot is the first free stack address before this instruction.
    The driver emits label b{i}, tracks depth and appends the draw subroutine.
    Give internal labels distinct names using i, such as f"yes{i}".
    """
    top, left = next_slot - 1, next_slot - 2
    if op == "PUSH":
        return [f"LDI {arg}", f"STA {next_slot}"]
    if op == "HALT":
        return ["STOP"]
    # Milestone 1. Add PRINT and use CALL draw.
    # Milestone 2. Implement LOAD, STORE, ADD, NEG and SUB.
    # Milestone 3. Translate JZ, JMP and COUNT.
    # Milestone 4. Produce a byte for each of EQ and LT.
    # Milestone 5. Multiply without a MUL instruction.
    raise NotImplementedError(f"Translate {op} at index {i}")
