"""Reference backend. Try each milestone before reading this file."""


def lower(op, arg, i, variables, next_slot):
    top, left = next_slot - 1, next_slot - 2
    if op == "PUSH":
        return [f"LDI {arg}", f"STA {next_slot}"]
    if op == "HALT":
        return ["STOP"]
    if op == "PRINT":
        return [f"LDA {top}", "CALL draw"]
    if op == "LOAD":
        return [f"LDA {variables[arg]}", f"STA {next_slot}"]
    if op == "STORE":
        return [f"LDA {top}", f"STA {variables[arg]}"]
    if op == "ADD":
        return [f"LDA {left}", f"ADDM {top}", f"STA {left}"]
    if op == "NEG":
        return [f"LDA {top}", "XOR 255", "ADD 1", f"STA {top}"]
    if op == "SUB":
        return [f"LDA {top}", "XOR 255", "ADD 1", f"ADDM {left}", f"STA {left}"]
    if op == "COUNT":
        return []  # The preflight has already checked the count.
    if op == "JMP":
        return [f"JMP b{arg}"]
    if op == "JZ":
        return [f"LDA {top}", f"JZ b{arg}"]
    if op in ("LT", "EQ"):
        # Carry means 255 - left + right >= 256. Add one to test equality.
        code = [f"LDA {left}", "XOR 255", f"ADDM {top}"]
        if op == "LT":
            code += [f"JC yes{i}"]
        else:
            code += ["ADD 1", f"JZ yes{i}"]
        return code + ["LDI 0", f"JMP done{i}", f"yes{i}:", "LDI 1",
                       f"done{i}:", f"STA {left}"]
    if op == "MUL":
        # X accumulates the product. Reuse the right slot as a countdown.
        return ["LDX 0", f"mul{i}:", f"LDA {top}", f"JZ done{i}", "SUB 1",
                f"STA {top}", "TXA", f"ADDM {left}", "TAX", f"JMP mul{i}",
                f"done{i}:", "TXA", f"STA {left}"]
    raise ValueError(f"Unknown instruction {op}")
