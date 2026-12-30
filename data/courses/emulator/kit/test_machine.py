"""Run all checks or select completed milestones with --through LESSON."""
import sys
import unittest
from pathlib import Path

from assemble import assemble
from machine import Machine


def machine(words):
    return Machine(bytes.fromhex(words))


def cartridge(name):
    text = Path(__file__).with_name(name + ".l8").read_text(encoding="utf-8")
    return machine(assemble(text))


class Tests(unittest.TestCase):
    # The lesson numbers refer to the console features each test requires.
    milestones = {
        6: ["fetch", "invalid_fetch"],
        7: ["transfers"],
        8: ["arithmetic", "carry"],
        9: ["bits"],
        10: ["unknown_opcode"],
        11: ["separate_memory"],
        12: ["index"],
        13: ["memory_sum"],
        14: ["rows"],
        15: ["toggle"],
        16: ["branches"],
        18: ["call", "stack_limits"],
        21: ["keys"],
        22: ["fuel", "display"],
        28: ["cartridge"],
        30: ["echo", "lamp"],
    }

    def test_fetch(self):
        m = machine("0000")
        self.assertEqual(m.step(0), "STOP")
        self.assertEqual(m.pc, 2)
        m = machine("0000 " * 127 + "00FF")
        m.pc = 254
        self.assertEqual(m.step(0), "STOP")
        self.assertEqual(m.pc, 0)

    def test_invalid_fetch(self):
        for pc in (1, 4, 254):
            m = machine("0000 0000")
            m.pc = pc
            self.assertEqual(m.step(0), "FAULT")
            self.assertEqual(m.pc, pc)

    def test_transfers(self):
        m = machine("01B0 07FF 0103 0801 0202")
        for expected in [(176,0), (176,176), (3,176), (176,176), (176,2)]:
            self.assertEqual(m.step(0), "RUN")
            self.assertEqual((m.a, m.x), expected)

    def test_arithmetic(self):
        m = machine("01FF 1001 1101")
        m.step(0)
        m.step(0)
        self.assertEqual((m.a, m.c), (0, 1))
        m.step(0)
        self.assertEqual((m.a, m.c), (255, 0))

    def test_carry(self):
        m = machine("01FF 1000 11FF 0103 0700 10FE 1101")
        for expected in [(255,0), (255,0), (0,1), (3,1), (3,1), (1,1), (0,1)]:
            self.assertEqual(m.step(0), "RUN")
            self.assertEqual((m.a, m.c), expected)

    def test_bits(self):
        m = machine("0181 1509 1405 1303 1202 1600 1600")
        for expected in [(129,0), (2,1), (7,1), (3,1), (1,1), (0,1), (0,0)]:
            self.assertEqual(m.step(0), "RUN")
            self.assertEqual((m.a, m.c), expected)

    def test_unknown_opcode(self):
        m = machine("01FE FF00")
        m.step(0)
        self.assertEqual(m.step(0), "FAULT")
        self.assertEqual((m.a, m.pc), (254, 4))

    def test_separate_memory(self):
        m = machine("0180 0400 0100 0300")
        for _ in range(4):
            self.assertEqual(m.step(0), "RUN")
        self.assertEqual((m.a, m.ram[0], m.rom[0]), (128, 128, 1))

    def test_index(self):
        m = machine("0204 01A5 06FD")
        for _ in range(3):
            m.step(0)
        self.assertEqual(m.ram[1], 165)
        m = machine("02FF 01FE 06FF 0100 02FD 0501")
        for _ in range(6):
            m.step(0)
        self.assertEqual((m.a, m.ram[254]), (254, 254))

    def test_memory_sum(self):
        m = machine("0180 04FE 17FE 17FE")
        for _ in range(3):
            m.step(0)
        self.assertEqual((m.a, m.c), (0, 1))
        m.step(0)
        self.assertEqual((m.a, m.c), (128, 0))

    def test_rows(self):
        m = machine("0000")
        m.ram[239] = 255
        m.ram[240] = 128
        m.ram[255] = 1
        self.assertEqual(m.screen(), ["#..............."] + ["."*16]*6 + ["...............#"])

    def test_toggle(self):
        m = machine("011F 0209 3200 3200 3200 3300")
        m.ram[239] = 19
        m.ram[240] = 255
        m.step(0)
        m.step(0)
        for expected in [(1,0), (0,1), (1,0)]:
            m.step(0)
            self.assertEqual((m.ram[243], m.c), expected)
        m.step(0)
        self.assertEqual(m.ram[239], 19)
        self.assertFalse(any(m.ram[240:]))

    def test_branches(self):
        for word, a, c, pc in [("2001", 0, 0, 1), ("21FE", 0, 0, 254),
                               ("2104", 1, 0, 2), ("2208", 2, 0, 8),
                               ("2209", 0, 1, 2), ("2307", 0, 1, 7),
                               ("2304", 5, 0, 2)]:
            m = machine(word)
            m.a, m.c = a, c
            self.assertEqual(m.step(0), "RUN")
            self.assertEqual(m.pc, pc)
            self.assertEqual(m.step(0), "FAULT")
            self.assertEqual(m.pc, pc)

    def test_call(self):
        m = machine("2404 0000 010D 2500")
        for _ in range(3):
            m.step(0)
        self.assertEqual((m.a, m.pc, m.stack), (13, 2, []))

    def test_stack_limits(self):
        m = machine("2500")
        self.assertEqual(m.step(0), "FAULT")
        self.assertEqual((m.pc, m.stack), (2, []))
        m = machine("2400")
        for _ in range(8):
            self.assertEqual(m.step(0), "RUN")
        self.assertEqual(m.step(0), "FAULT")
        self.assertEqual((m.pc, m.stack), (2, [2]*8))

    def test_keys(self):
        m = machine("3000 0400 3000")
        for _ in range(3):
            self.assertEqual(m.step(3), "RUN")
        self.assertEqual((m.a, m.ram[0]), (3, 3))

    def test_fuel(self):
        self.assertEqual(machine("2000").frame(0, 10), "LIMIT")
        self.assertEqual(machine("2400").frame(0, 9), "FAULT")
        self.assertEqual(machine("2001").frame(0, 2), "FAULT")

    def test_display(self):
        m = machine("0108 0203 3200 3100 3200 0000")
        self.assertEqual(m.frame(0, 4), "WAIT")
        self.assertEqual(m.ram[247], 128)
        self.assertEqual(m.screen()[3], "........#.......")
        self.assertEqual(m.frame(0, 2), "STOP")
        self.assertEqual((m.c, m.ram[247]), (1, 0))

    def test_cartridge(self):
        m = cartridge("beacon")
        for keys in (2, 2, 0, 0, 0, 0, 0, 0):
            self.assertEqual(m.frame(keys, 128), "WAIT")
        self.assertEqual(m.ram[3], 1)
        self.assertEqual(m.screen()[-1], ".........#......")

    def test_echo(self):
        m = cartridge("echo")
        columns = [0] * 4
        for t, key in enumerate((2, 2, 1, 2, 0, 0, 0, 1, 2)):
            columns.append((columns[-1] + (0, -1, 1)[key]) % 16)
            self.assertEqual(m.frame(key, 128), "WAIT")
            self.assertEqual(m.ram[1], (t + 1) % 4)
            for row, x in [(2, columns[-1]), (5, columns[t])]:
                self.assertEqual(m.screen()[row], "." * x + "#" + "." * (15 - x))

    def test_lamp(self):
        m = cartridge("lamp")
        self.assertEqual(m.frame(0, 128), "WAIT")
        self.assertEqual(m.ram[1], 0)
        for i, key in enumerate("RRLLLLLR", 1):
            self.assertEqual(m.frame(1 if key == "L" else 2, 128),
                             "STOP" if i == 8 else "WAIT")
            self.assertEqual(m.ram[1], i)
        self.assertEqual(m.ram[248], 0xA5)
        self.assertEqual(m.screen()[7], "########........")


if __name__ == "__main__":
    if "--through" in sys.argv:
        if (len(sys.argv) != 3 or sys.argv[1] != "--through" or
                not sys.argv[2].isdigit() or not 6 <= int(sys.argv[2]) <= 30):
            sys.exit("Use python3 test_machine.py --through N with N from 6 through 30.")
        tests = ["Tests.test_" + name for lesson, names in Tests.milestones.items()
                 if lesson <= int(sys.argv[2]) for name in names]
        sys.argv[1:] = tests
    unittest.main()
