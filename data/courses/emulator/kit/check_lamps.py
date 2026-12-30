"""Verify both workshop functions, optionally playing every route on your CPU."""
import argparse
from pathlib import Path


def distances():
    # Independent model. Store the set of lit columns and move a marker around
    # the ring. Each round visits a full layer of equally long walks.
    result = {}
    layer = {(0, frozenset())}
    seen = set(layer)
    depth = 0
    while layer:
        following = set()
        for pos, lit in layer:
            value = sum(2 ** (7 - i) for i in lit)
            result.setdefault(value, depth)
            for j in ((pos + 1) % 8, (pos + 7) % 8):
                following.add((j, lit ^ {j}))
        layer = following - seen
        seen.update(layer)
        depth += 1
    assert len(result) == 256
    return result


def replay(target, route):
    from assemble import assemble
    from machine import Machine

    text = Path(__file__).with_name("lamp.l8").read_text(encoding="utf-8")
    # The cartridge's first instruction loads its target byte.
    rom = bytearray.fromhex(assemble(text))
    assert rom[:2] == bytes([1, 0xA5])
    rom[1] = target
    m = Machine(bytes(rom))
    for i, key in enumerate("." + route):
        status = m.frame(".LR".index(key), 128)
        expected = "STOP" if i == len(route) else "WAIT"
        if status != expected or m.ram[1] != i:
            raise AssertionError(f"Target {target:02X}, frame {i+1} returned {status}, moves {m.ram[1]}")
    if m.ram[248] != target or m.ram[254] != 255:
        raise AssertionError(f"Wrong final screen for {target:02X}")


def check(student, cpu):
    for col in range(8):
        for value in range(256):
            for action, delta in [("L", -1), ("R", 1)]:
                dest = (col + delta) % 8
                expected = dest, value ^ (128 >> dest)
                got = student.move((col, value), action)
                if got != expected:
                    raise AssertionError(f"From {(col, value)} go {action}. Expected {expected}, got {got}")
    print("Passed all 4096 single moves.")
    lengths = distances()
    for target in range(256):
        route = student.solve(target)
        if not isinstance(route, str) or set(route) - set("LR"):
            raise AssertionError(f"Target {target:02X} needs a string of L and R moves")
        if len(route) != lengths[target]:
            raise AssertionError(f"Target {target:02X} needs {lengths[target]} moves, got {len(route)}")
        state = (0, 0)
        for action in route:
            state = student.move(state, action)
        if state[1] != target:
            raise AssertionError(f"Target {target:02X} got {state[1]:02X} after {route}")
        if cpu:
            replay(target, route)
    print("Passed all 256 shortest routes." + (" Verified on your emulator." if cpu else ""))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--answer", action="store_true", help="use the sample planner")
    parser.add_argument("--cpu", action="store_true", help="also test machine.py with lamp.l8")
    args = parser.parse_args()
    if args.answer:
        import lamps_answer as student
    else:
        import lamps as student
    check(student, args.cpu)
