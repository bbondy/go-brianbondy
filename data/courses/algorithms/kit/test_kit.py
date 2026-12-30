"""Small self-checks for the project data and tools."""
import io
import unittest
from contextlib import redirect_stdout
from pathlib import Path

from generate import generate
from oracle import answers
from replay import clock, replay
from timetable import read_timetable

HERE = Path(__file__).resolve().parent


class KitTests(unittest.TestCase):
    def test_example_files(self):
        for name in ("morning", "overnight"):
            with self.subTest(name=name):
                with (HERE / (name + ".txt")).open() as source:
                    _, rides, commands = read_timetable(source)
                expected = (HERE / (name + ".answers.txt")).read_text().splitlines()
                self.assertEqual(list(answers(rides, commands)), expected)
                with redirect_stdout(io.StringIO()):
                    replay(rides, commands, expected)

    def test_generated_journeys_are_feasible(self):
        for seed in range(20):
            source = io.StringIO("\n".join(generate(seed)))
            _, rides, commands = read_timetable(source)
            with redirect_stdout(io.StringIO()):
                replay(rides, commands, list(answers(rides, commands)))

    def test_invalid_connections(self):
        source = io.StringIO("3 2 1\n1 2 3 8\n2 3 7 9\nPLAN 1 3 0")
        _, rides, commands = read_timetable(source)
        with redirect_stdout(io.StringIO()):
            with self.assertRaisesRegex(ValueError, "too early"):
                replay(rides, commands, ["9 2 1 2"])

    def test_closed_trip(self):
        source = io.StringIO("2 1 2\n1 2 3 8\nCLOSE 1\nPLAN 1 2 0")
        _, rides, commands = read_timetable(source)
        with redirect_stdout(io.StringIO()):
            with self.assertRaisesRegex(ValueError, "closed"):
                replay(rides, commands, ["8 1 1"])

    def test_tie_order_and_first_prefix(self):
        source = io.StringIO("3 3 1\n1 2 3 5\n1 2 1 6\n2 3 7 9\nPLAN 1 3 0")
        _, rides, commands = read_timetable(source)
        self.assertEqual(list(answers(rides, commands)), ["9 2 1 3"])
        with redirect_stdout(io.StringIO()):
            with self.assertRaisesRegex(ValueError, "should be"):
                replay(rides, commands, ["9 2 2 3"])

    def test_midnight(self):
        self.assertEqual(clock(1450), "day 1 00:10")

    def test_positive_trip_duration(self):
        source = io.StringIO("2 1 1\n1 2 3 3\nPLAN 1 2 0")
        with self.assertRaisesRegex(ValueError, "positive duration"):
            read_timetable(source)


if __name__ == "__main__":
    unittest.main()
