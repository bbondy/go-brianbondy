#!/usr/bin/env python3
"""Encode an LED drawing or view a controller's eight output bytes."""
import argparse
import sys
from pathlib import Path


def bounded(s, low, high):
    n = int(s, 10)
    if not low <= n <= high:
        raise ValueError(f"{n} is outside {low} to {high}.")
    return n


def encode(text):
    words = []
    for line, entry in enumerate(text.splitlines(), 1):
        fields = entry.split("#", 1)[0].split()
        if not fields:
            continue
        try:
            action, *args = fields
            if action == "row" and len(args) == 2:
                y = bounded(args[0], 0, 7)
                words.append(y * 2048 + bounded(args[1], 0, 255))
            elif action == "toggle" and len(args) == 2:
                x, y = (bounded(a, 0, 7) for a in args)
                words.append(49152 + y * 2048 + x * 256)
            elif action in ("right", "down") and len(args) == 3:
                x, y = (bounded(a, 0, 7) for a in args[:2])
                op = 1 if action == "right" else 2
                words.append(op * 16384 + y * 2048 + x * 256 + bounded(args[2], 1, 8))
            else:
                raise ValueError("Use row y byte, toggle x y, right x y length or down x y length.")
            if len(words) > 64:
                raise ValueError("At most 64 commands per drawing.")
        except ValueError as error:
            raise ValueError(f"Line {line}: {error}") from None
    return "\n".join(map(str, [len(words), *words]))


def view(text):
    rows = text.splitlines()
    if len(rows) != 8:
        raise ValueError("Expected eight output lines, one per row.")
    return "\n".join(
        f"{bounded(row, 0, 255):08b}".replace("0", ".").replace("1", "#")
        for row in rows
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=["encode", "view"])
    parser.add_argument("file", type=Path, help="drawing or output file")
    args = parser.parse_args()
    try:
        text = args.file.read_text(encoding="utf-8")
        print(encode(text) if args.mode == "encode" else view(text))
    except (OSError, ValueError) as error:
        sys.exit(str(error))


if __name__ == "__main__":
    main()
