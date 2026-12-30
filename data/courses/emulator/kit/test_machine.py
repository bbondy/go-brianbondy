"""Small public milestones. Finish the corresponding methods in machine.py."""
import unittest
from pathlib import Path

from assemble import assemble
from machine import Machine


def machine(words):
    return Machine(bytes.fromhex(words))


class Tests(unittest.TestCase):
    def test_fetch(self):
        m = machine("0000")
        self.assertEqual(m.step(0), "STOP")
        self.assertEqual(m.pc, 2)

    def test_arithmetic(self):
        m = machine("01FF 1001 1101")
        m.step(0)
        m.step(0)
        self.assertEqual((m.a, m.c), (0, 1))
        m.step(0)
        self.assertEqual((m.a, m.c), (255, 0))

    def test_index(self):
        m = machine("0204 01A5 06FD")
        for _ in range(3):
            m.step(0)
        self.assertEqual(m.ram[1], 165)

    def test_call(self):
        m = machine("2404 0000 010D 2500")
        for _ in range(3):
            m.step(0)
        self.assertEqual((m.a, m.pc, m.stack), (13, 2, []))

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
        text = Path(__file__).with_name("beacon.l8").read_text(encoding="utf-8")
        m = machine(assemble(text))
        for keys in (2, 2, 0, 0, 0, 0, 0, 0):
            self.assertEqual(m.frame(keys, 128), "WAIT")
        self.assertEqual(m.ram[3], 1)
        self.assertEqual(m.screen()[-1], ".........#......")


if __name__ == "__main__":
    unittest.main()
