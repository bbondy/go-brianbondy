"""Build and test Night Passage boards. Understand the solver in PASSAGE.md."""
import argparse
from pathlib import Path
import re

from assemble import assemble


DEFAULT = (8, 10, 13, 14, 11, 8, 5, 3, 2, 5, 8, 6)
DIRECTIONS = {".": 0, "L": -1, "R": 1}
MASKS = {".": 0, "L": 1, "R": 2}


def build(gaps, spacing):
    """Patch the twelve data loads and the timer constant in the supplied source."""
    if len(gaps) != 12 or not all(0 <= col <= 15 for col in gaps):
        raise ValueError("Choose twelve columns from 0 through 15.")
    if not 1 <= spacing <= 5:
        raise ValueError("Choose a spacing from 1 through 5.")
    text = Path(__file__).with_name("passage.l8").read_text(encoding="utf-8")
    for address, value in [*enumerate(gaps, 16), (2, spacing - 1)]:
        pattern = rf"^LDI \d+\nSTA {address}$"
        text, changes = re.subn(pattern, f"LDI {value}\nSTA {address}", text, flags=re.M)
        if changes != 1:
            raise ValueError(f"Expected one literal store at {address}. Keep passage.l8 unchanged.")
    return text


def opening(gaps, spacing, frame):
    """Return the first open column on the boat's row, or None for open water."""
    index, offset = divmod(frame - 8, spacing)
    return gaps[index] if not offset and 0 <= index < len(gaps) else None


def plan(gaps, spacing):
    """Find a safe tape minimizing left and right presses, or None.

    Work backward from the last gate. Each entry represents a suffix that
    starts with the boat at a given column just before reading the next key.
    Ties prefer '.', then 'L', then 'R' at the first differing frame.
    """
    suffix = [(0, "")] * 16
    for frame in range(8 + (len(gaps) - 1) * spacing, 0, -1):
        gap = opening(gaps, spacing, frame)
        earlier = []
        for start in range(16):
            choices = []
            for key, step in DIRECTIONS.items():
                col = (start + step) % 16
                if gap is not None and (col - gap) % 16 >= 2:
                    continue
                if suffix[col] is not None:
                    cost, rest = suffix[col]
                    choices.append((cost + abs(step), key + rest))
            earlier.append(min(choices, default=None))
        suffix = earlier
    return suffix[7][1] if suffix[7] is not None else None


def recording(text, tape):
    """Format a lesson 30 input, using the same 128-attempt frame budget as the lab."""
    if not 1 <= len(tape) <= 500 or any(key not in MASKS for key in tape):
        raise ValueError("Use 1 to 500 characters from .LR")
    buttons = " ".join(str(MASKS[key]) for key in tape)
    return f"{len(tape)} 128\n{assemble(text)}\n{buttons}"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--gaps", type=int, nargs=12, default=DEFAULT, metavar="X")
    parser.add_argument("--spacing", type=int, default=3, help="1 to 5 frames between gates")
    action = parser.add_mutually_exclusive_group()
    action.add_argument("--solve", action="store_true", help="show a minimum-movement solution")
    action.add_argument("--replay", metavar="TAPE", help="print lesson 30 input for .LR controls")
    args = parser.parse_args()
    try:
        text = build(args.gaps, args.spacing)
        if args.solve:
            tape = plan(args.gaps, args.spacing)
            print(tape if tape else "IMPOSSIBLE")
        elif args.replay is not None:
            print(recording(text, args.replay.upper()))
        else:
            print(text, end="")
    except ValueError as error:
        parser.error(str(error))


if __name__ == "__main__":
    main()
