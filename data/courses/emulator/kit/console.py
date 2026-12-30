"""Play a cartridge on your own Machine. Type a direction to advance one frame."""
from pathlib import Path
import sys

from assemble import assemble
from machine import Machine


def play(name):
    words = assemble(Path(name).read_text(encoding="utf-8"))
    machine = Machine(bytes.fromhex(words))
    while True:
        action = input("a = left, d = right, Enter = stay, q = quit > ").lower()
        if action == "q":
            return
        keys = {"a": 1, "d": 2}.get(action, 0)
        status = machine.frame(keys, 128)
        print(*machine.screen(), sep="\n")
        print(f"{status}   PC {machine.pc:02X}   A {machine.a:02X}   X {machine.x:02X}")
        if status != "WAIT":
            return


if __name__ == "__main__":
    play(sys.argv[1] if len(sys.argv) > 1 else "beacon.l8")
