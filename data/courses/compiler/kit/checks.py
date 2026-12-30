#!/usr/bin/env python3
"""Check stages as you implement them. Run python3 checks.py scan first."""
import argparse
import sys
from pathlib import Path

from chalk import process


def sample(name):
    return (Path(__file__).parent / "programs" / name).read_text(encoding="utf-8").rstrip("\n")


TESTS = {
    "scan": [
        ("0# test\nx_1==2", "0 0\n8 x_1\n11 ==\n13 2"),
        ("# skip @", "EMPTY"),
        ("001+-2", "0 001\n3 +\n4 -\n5 2"),
        ("1000001", "ERROR LEX"),
        ("print 3; ?", "ERROR LEX"),
    ],
    "expr": [
        ("2 + 4 * x", '["+",2,["*",4,"x"]]'),
        ("-(a == b)", '["neg",["==","a","b"]]'),
        ("8 - 2 - 1", '["-",["-",8,2],1]'),
        ("8 - (2 - 1)", '["-",8,["-",2,1]]'),
        ("a==b==c", "ERROR SYNTAX"),
        ("3 4", "ERROR SYNTAX"),
    ],
    "parse": [
        ("# blank", "[]"),
        ("let y=8; set y=0;", '[["let","y",8],["set","y",0]]'),
        ("repeat 5 { print 1; }", '[["repeat",5,[["print",1]]]]'),
        ("if x {} else {}", '[["if","x",[],[]]]'),
        ("if 2 {}", "ERROR SYNTAX"),
        ("let set = 3;", "ERROR SYNTAX"),
        ("print 1", "ERROR SYNTAX"),
    ],
    "names": [
        ("let x=1; set x=x+1; print x;", "OK"),
        ("let x=x;", "ERROR NAME"),
        ("let x=1; let x=2;", "ERROR NAME"),
        ("set y=3;", "ERROR NAME"),
        ("repeat 0 {let x=0;}", "ERROR NAME"),
        ("if 0 {print undeclared;} else {}", "ERROR NAME"),
    ],
    "code": [
        ("# empty", "HALT"),
        ("print 2 + 3 * 4;", "PUSH 2\nPUSH 3\nPUSH 4\nMUL\nADD\nPRINT\nHALT"),
        ("if 1 {} else {}", "PUSH 1\nJZ 3\nJMP 3\nHALT"),
        ("repeat 1 {}", "PUSH 1\nCOUNT\nSTORE $0\nLOAD $0\nJZ 10\nLOAD $0\nPUSH 1\nSUB\nSTORE $0\nJMP 3\nHALT"),
        (sample("price.chalk"), sample("price.code")),
    ],
    "vm": [
        ("HALT", "EMPTY"),
        (sample("price.code"), "39"),
        ("PUSH 1\nPUSH 5\nSUB\nPRINT\nHALT", "-4"),
        ("PUSH 1\nPRINT\nPUSH -1\nCOUNT\nHALT", "ERROR COUNT"),
        ("JMP 0", "ERROR STEPS"),
        ("PUSH 1000000\nPUSH 2\nMUL\nPRINT\nHALT", "ERROR RANGE"),
    ],
    "run": [
        (sample("stairs.chalk"), "1\n3\n6\n10\n15\n21"),
        (sample("valley.chalk"), sample("valley.expected.txt")),
        (sample("price.chalk"), "39"),
        (sample("grid.chalk"), "-1\n1\n2\n3\n10\n-1\n12\n13\n20\n21\n-1\n23"),
        ("print 0; repeat -1 {}", "ERROR COUNT"),
        ("print ; @", "ERROR LEX"),
        ("print a; print ;", "ERROR SYNTAX"),
        ("if 1 {} else {print 1000000+1;}", "EMPTY"),
    ],
}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("stage", choices=[*TESTS, "all"])
    args = parser.parse_args()
    stages = TESTS if args.stage == "all" else [args.stage]
    for stage in stages:
        for i, (text, expected) in enumerate(TESTS[stage], 1):
            try:
                actual = process(stage, text)
            except ValueError as error:
                actual = f"ERROR {error}"
            except NotImplementedError as error:
                sys.exit(f"{stage} is waiting for your implementation. {error}")
            if expected != actual:
                sys.exit(f"Failed {stage} case {i}\nInput\n{text}\nExpected\n{expected}\nReceived\n{actual}")
        print(f"{stage} passed {len(TESTS[stage])} checks")


if __name__ == "__main__":
    main()
