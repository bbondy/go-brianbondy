#!/usr/bin/env python3
"""Plot a Chalk output file with the zero axis down the middle."""
import argparse
import sys
from pathlib import Path


def chart(rows, width=20):
    if rows == ["EMPTY"]:
        return "No output to plot."
    if not rows or any(not row.lstrip("-").isdigit() for row in rows):
        raise ValueError("Supply successful output with one integer per line.")
    values = [int(row) for row in rows]
    peak = max(1, max(map(abs, values)))
    lines = []
    for value in values:
        size = max(1, round(abs(value) * width / peak)) if value else 0
        left = "#" * size if value < 0 else ""
        right = "#" * size if value > 0 else ""
        lines.append(f"{value:8} {left:>{width}}|{right}")
    return "\n".join(lines)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("file", type=Path)
    args = parser.parse_args()
    try:
        print(chart(args.file.read_text(encoding="utf-8").splitlines()))
    except (OSError, ValueError) as error:
        sys.exit(str(error))


if __name__ == "__main__":
    main()
