"""Make new practice cases or check a local program. Run only code you trust.

Print one input with --seed 42, then repeat that command with --answer to see
the expected result. To test many seeds, put -- before your program command.
No program or output is uploaded. These drills do not award completion codes.
"""
import argparse
from pathlib import Path
import random
import subprocess
import sys
import tempfile

from extra_cases import generate


def compare(actual, expected):
    """Match the ordinary checker. Allow CRLF and one final line break."""
    text = actual.replace(b"\r\n", b"\n").removesuffix(b"\n")
    if text == expected.encode():
        return None
    try:
        rows = text.decode().split("\n")
    except UnicodeDecodeError:
        return "Output is not UTF-8 text."
    wanted = expected.split("\n")
    for i, (left, right) in enumerate(zip(rows, wanted), 1):
        if left != right:
            detail = " Check the spacing." if left.split() == right.split() else ""
            return (f"First difference on line {i}.{detail}\n"
                    f"Expected {right[:160]!r}\nReceived {left[:160]!r}")
    return f"Expected {len(wanted)} lines but received {len(rows)}."


def run(command, data, expected):
    with tempfile.TemporaryFile() as output:
        try:
            result = subprocess.run(command, input=(data + "\n").encode(),
                                    stdout=output, timeout=10)
        except subprocess.TimeoutExpired:
            return "Your program ran for more than 10 seconds."
        except OSError as error:
            sys.exit(f"Could not start your command. {error}")
        if result.returncode:
            return f"Your program exited with status {result.returncode}."
        output.seek(0)
        raw = output.read(2_000_001)
    if len(raw) > 2_000_000:
        return "Your program printed more than 2 MB."
    return compare(raw, expected)


def main(last):
    parser = argparse.ArgumentParser(description=__doc__,
                                     usage="%(prog)s LESSON [--seed N] [--answer | --count N -- COMMAND ...]")
    parser.add_argument("lesson", type=int, help=f"exercise number from 1 to {last}")
    parser.add_argument("--seed", type=int, help="starting case number, default random")
    parser.add_argument("--count", type=int, help="program runs, default 10")
    parser.add_argument("--answer", action="store_true", help="show the expected output for one input")
    parts = sys.argv[1:]
    split = parts.index("--") if "--" in parts else len(parts)
    args = parser.parse_args(parts[:split])
    command = parts[split + 1:]
    if split < len(parts) and not command:
        parser.error("Add a run command after --")
    if not 1 <= args.lesson <= last:
        parser.error(f"Choose a lesson from 1 to {last}.")
    if args.count is not None and (not command or not 1 <= args.count <= 10000):
        parser.error("Use --count from 1 to 10000 with a run command.")
    if args.answer and command:
        parser.error("Use --answer alone or omit it to test your command.")
    if args.seed is not None and args.seed < 0:
        parser.error("Choose a nonnegative seed.")
    start = args.seed if args.seed is not None else random.SystemRandom().randrange(1 << 31)
    lesson = args.lesson
    if not command:
        data, expected = generate(lesson, start)
        print(f"Lesson {lesson}, seed {start}", file=sys.stderr)
        print(expected if args.answer else data)
        return

    count = args.count or 10
    for seed in range(start, start + count):
        data, expected = generate(lesson, seed)
        failure = run(command, data, expected)
        if failure:
            print(f"Lesson {lesson}, seed {seed} failed after {seed-start} passing runs.")
            print(failure)
            print("Input")
            print(data)
            print("Show the full expected output")
            print(f"python3 {Path(__file__).name} {lesson} --seed {seed} --answer")
            sys.exit(1)
    print(f"Passed {count} practice runs for lesson {lesson}, seeds {start} through {start+count-1}.")
    print("Use the regular lesson checker to save progress.")


# The workbook supplies the number of lessons for this course.
