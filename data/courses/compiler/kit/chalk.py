#!/usr/bin/env python3
"""Inspect, compile and run Chalk programs as you build pipeline.py."""
import argparse
import json
import sys
from pathlib import Path

import pipeline


def compact(value):
    return json.dumps(value, separators=(",", ":"))


def process(mode, source):
    if mode == "vm":
        return pipeline.execute(source.splitlines())
    if len(source.removesuffix("\n")) > 512 or not source.isascii():
        raise ValueError("LIMIT")
    tokens = pipeline.scan(source)
    if mode == "scan":
        return "\n".join(f"{i} {word}" for word, i in tokens) or "EMPTY"
    parser = pipeline.Parser(tokens)
    if mode == "expr":
        expr = parser.expression()
        if parser.peek() != "<end>":
            raise ValueError("SYNTAX")
        return compact(expr)
    tree = parser.program()
    if mode == "parse":
        return compact(tree)
    pipeline.resolve(tree)
    if mode == "names":
        return "OK"
    listing = pipeline.generate(tree)
    if mode == "code":
        return "\n".join(listing)
    return pipeline.execute(listing)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=["scan", "expr", "parse", "names", "code", "vm", "run"])
    parser.add_argument("file", type=Path, nargs="?", help="source file, or omit to use stdin")
    args = parser.parse_args()
    # A parenthesized expression uses several method calls for each nesting level.
    sys.setrecursionlimit(max(sys.getrecursionlimit(), 4096))
    try:
        text = args.file.read_text(encoding="utf-8") if args.file else sys.stdin.read()
        print(process(args.mode, text))
    except ValueError as error:
        print("ERROR", error)
    except (OSError, NotImplementedError) as error:
        sys.exit(str(error))


if __name__ == "__main__":
    main()
