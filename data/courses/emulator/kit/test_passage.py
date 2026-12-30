"""Check the game with a small independent model, optionally using a learner's CPU."""
import argparse
from pathlib import Path
import random
import sys

from assemble import assemble
from extra_cases import Console, picture
from river import build, plan, DEFAULT, MASKS


def render(gaps, spacing, clock, column):
    """Draw from the absolute frame number, without scrolling a framebuffer."""
    board = [list("." * 16) for _ in range(8)]
    for index, hole in enumerate(gaps):
        row = clock - (1 + index * spacing)
        if 0 <= row < 8:
            board[row] = list("#" * 16)
            board[row][hole] = "."
            board[row][(hole + 1) % 16] = "."
    crash = board[-1][column] == "#"
    board[-1][column] = "#"
    return "\n".join(map("".join, board)), crash


def play(source, gaps, spacing, tape, cpu=False, through=4):
    rom = bytes.fromhex(assemble(source))
    if cpu:
        from machine import Machine
        game = Machine(rom)
    else:
        game = Console(list(zip(rom[::2], rom[1::2])))
    col = 7
    last = 8 + (len(gaps) - 1) * spacing
    for clock, key in enumerate(tape, 1):
        mask = MASKS[key]
        col = (col + [0, -1, 1][mask]) % 16
        if cpu:
            status = game.frame(mask, 128)
            screen = "\n".join(game.screen()) if through >= 2 else None
        else:
            status = game.advance(128, mask)
            screen = picture(game.ram)
        expected, crash = render(gaps if through >= 3 else (), spacing, clock, col)
        score = max(0, 1 + (clock - 8) // spacing) - int(crash)
        end = 2 if crash else 1 if clock == last else 0

        def check(name, got, wanted):
            if got != wanted:
                raise ValueError(f"Frame {clock}, keys {tape[:clock]}. Check {name}.\n"
                                 f"Expected\n{wanted}\nReceived\n{got}")

        check("column", game.ram[0], col)
        check("clock", game.ram[1], clock)
        check("frame result", status, "STOP" if through >= 4 and end else "WAIT")
        if through >= 2:
            check("river", screen, expected)
        if through >= 4:
            check("score", game.ram[3], score)
            check("outcome", game.ram[5], end)
        if through >= 4 and end:
            return clock, score, end
        # Stage 3 checks the gate pattern before collision code is added.
        if through == 3 and clock == 7:
            break
    return clock, game.ram[3], 0


def suite(source, gaps, spacing, cpu, through):
    tape = plan(gaps, spacing)
    tests = ["........", "L" * 16, "R" * 16, "LRRL" * 4, "R......."]
    if tape is not None:
        tests.append(tape)
    rng = random.Random(117)
    tests.extend("".join(rng.choices(".LR", k=25)) for _ in range(20))
    for keys in tests:
        clock, score, end = play(source, gaps, spacing, keys, cpu, through)
        if through == 4 and keys == tape and (clock, score, end) != (len(tape), 12, 1):
            raise ValueError("The route should reach the harbor.")
    return len(tests)


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--cpu", action="store_true", help="use your completed machine.py")
    ap.add_argument("--game", type=Path, help="check a student version of the default game")
    ap.add_argument("--through", type=int, choices=range(1, 5), default=4)
    args = ap.parse_args()
    if args.through < 4 and not args.game:
        ap.error("Use --game with --through to check an unfinished program.")
    if args.game:
        boards = [(args.game.read_text(encoding="utf-8"), DEFAULT, 3)]
    else:
        boards = [(build(DEFAULT, 3), DEFAULT, 3)]
        for spacing in range(1, 6):
            for gaps in [(15,) * 12, tuple(range(12)), DEFAULT, (0, 8) * 6]:
                boards.append((build(gaps, spacing), gaps, spacing))
    total = 0
    for source, gaps, spacing in boards:
        try:
            total += suite(source, gaps, spacing, args.cpu, args.through)
        except (ValueError, NotImplementedError) as error:
            sys.exit(f"Openings {gaps}, spacing {spacing}.\n{error}")
    print(f"Passed {total} tapes through stage {args.through}.")


if __name__ == "__main__":
    main()
