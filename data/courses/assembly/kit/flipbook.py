#!/usr/bin/env python3
"""Make and test 8 by 8 LED films. See ANIMATION.md. Python 3.8 or newer."""
import argparse
import itertools
import os
import random
import re
import shutil
import sys
import time
from pathlib import Path

import draw
import runner

BLANK = (0,) * 8
MAX_PACKETS = 32
MAX_HOLD = 8
FILMS = Path(__file__).resolve().parent / "films"


def read(path):
    try:
        return path.read_text(encoding="utf-8")
    except (OSError, UnicodeError) as error:
        raise ValueError(f"Cannot read {path}. {error}") from None


def art(text):
    """Parse the storyboard into (duration, row bytes) pairs."""
    frames = []
    rows = []
    hold = None
    for line, raw in enumerate(text.splitlines(), 1):
        entry = raw.split(";", 1)[0].strip()
        if not entry:
            continue
        if hold is None:
            match = re.fullmatch(r"frame\s+([1-8])", entry)
            if not match:
                raise ValueError(f"Line {line} needs a header such as frame 2.")
            if len(frames) == MAX_PACKETS:
                raise ValueError(f"Line {line} exceeds the limit of 32 frames.")
            hold = int(match[1])
            continue
        if not re.fullmatch(r"[.#]{8}", entry):
            raise ValueError(f"Line {line} needs eight pixels made of . and #.")
        rows.append(int(entry.replace(".", "0").replace("#", "1"), 2))
        if len(rows) == 8:
            frames.append((hold, tuple(rows)))
            rows = []
            hold = None
    if hold is not None:
        raise ValueError(f"Frame {len(frames) + 1} has {len(rows)} pixel rows. Expected eight.")
    if not frames:
        raise ValueError("Start the film with a frame header and eight pixel rows.")
    return frames


def encode(frames):
    """One byte for packet count, then hold, changed rows and XOR bytes."""
    previous = BLANK
    data = bytearray([len(frames)])
    for hold, picture in frames:
        mask = 0
        payload = []
        for y, row in enumerate(picture):
            delta = row ^ previous[y]
            if delta:
                mask |= 128 >> y
                payload.append(delta)
        data.extend([hold, mask] + payload)
        previous = picture
    return bytes(data)


def decimal(data):
    """Check the envelope and format runner input. The assembly applies the deltas."""
    if not data or not 1 <= data[0] <= MAX_PACKETS:
        raise ValueError("Expected a packet count from 1 to 32.")
    lines = [str(data[0])]
    start = 1
    for packet in range(1, data[0] + 1):
        if start + 2 > len(data):
            raise ValueError(f"Packet {packet} needs a hold count and a mask.")
        if not 1 <= data[start] <= MAX_HOLD:
            raise ValueError(f"Packet {packet} needs a hold count from 1 to 8.")
        end = start + 2 + bin(data[start + 1]).count("1")
        if end > len(data):
            raise ValueError(f"Packet {packet} is missing a changed row.")
        if 0 in data[start + 2:end]:
            raise ValueError(f"Packet {packet} has a zero delta. Omit unchanged rows.")
        lines.append(" ".join(map(str, data[start:end])))
        start = end
    if start != len(data):
        raise ValueError("Unexpected bytes after the last packet.")
    return "\n".join(lines)


def pack(frames):
    return decimal(encode(frames))


def ticks(frames):
    """Expand artwork directly, independent of the assembly or compression."""
    return [picture for hold, picture in frames for _ in range(hold)]


def unpack_rows(values):
    if not values or len(values) % 8:
        raise ValueError(f"Expected eight rows per tick. Received {len(values)} values.")
    if len(values) > 8 * MAX_HOLD * MAX_PACKETS:
        raise ValueError("This player accepts at most 256 ticks.")
    for i, row in enumerate(values):
        if not 0 <= row <= 255:
            raise ValueError(f"Tick {i // 8 + 1}, row {i % 8} has {row}. Expected 0 to 255.")
    return [tuple(values[i:i + 8]) for i in range(0, len(values), 8)]


def picture_text(rows):
    return draw.view("\n".join(map(str, rows)))


def display(pictures, live):
    columns, height = shutil.get_terminal_size()
    animate = (live and sys.stdout.isatty() and os.environ.get("TERM") != "dumb"
               and columns >= 18 and height >= 10)
    if live and not animate:
        print("Using stills. For live playback use an ANSI terminal at least 18 by 10.",
              file=sys.stderr)
    if animate:
        for i, picture in enumerate(pictures, 1):
            if i > 1:
                print("\033[9A\r", end="")  # Return to the previous heading.
            print(f"Tick {i:03}/{len(pictures):03}")
            print(picture_text(picture).replace("#", "##").replace(".", "  "), flush=True)
            time.sleep(0.25)
        return

    start = 1
    for picture, group in itertools.groupby(pictures):
        end = start + sum(1 for _ in group) - 1
        print(f"Tick {start}" if start == end else f"Ticks {start} to {end}")
        print(picture_text(picture))
        start = end + 1


def simulate(program, numbers):
    tokens = iter(numbers.split())
    result = list(runner.execute(program, tokens))
    if next(tokens, None) is not None:
        raise ValueError("The program exited with unread input. Check the packet and row loops.")
    return result


def compare(program, frames):
    """Compare the actual printed stream with every pixel in the art."""
    expected = ticks(frames)
    result = simulate(program, pack(frames))
    for tick, rows in enumerate(expected, 1):
        for y, row in enumerate(rows):
            pos = 8 * (tick - 1) + y
            where = f"Tick {tick}, row {y}"
            if pos >= len(result):
                raise ValueError(f"{where} is missing. Expected {row} there.")
            got = result[pos]
            if got != row:
                if not 0 <= got <= 255:
                    raise ValueError(f"{where} printed {got}. Print an unsigned byte, 0 to 255.")
                x = 8 - (got ^ row).bit_length()
                raise ValueError(
                    f"{where} differs first at x = {x}. "
                    f"Expected {row} ({row:08b}), got {got} ({got:08b})."
                )
    if len(result) > 8 * len(expected):
        raise ValueError(f"Unexpected output after tick {len(expected)}. Check the hold count.")
    return unpack_rows(result)


def cases():
    yield 1, "clear screen", [(1, BLANK)]
    yield 2, "top left", [(1, (128,) + (0,) * 7)]
    yield 2, "middle row", [(1, (0, 0, 0, 1, 0, 0, 0, 0))]
    yield 2, "unsigned bottom edge", [(1, (0,) * 7 + (255,))]
    yield 3, "separated rows", [(1, (129, 0, 0, 36, 0, 16, 0, 66))]
    diagonal = (128, 64, 32, 16, 8, 4, 2, 1)
    yield 3, "eight changes", [(1, diagonal)]
    yield 4, "side step", [(1, (128,) + (0,) * 7), (1, (64,) + (0,) * 7)]
    yield 4, "keep then erase", [(1, diagonal), (1, diagonal), (1, BLANK)]
    yield 4, "crossing", [(1, diagonal), (1, (129, 64, 32, 16, 8, 4, 2, 129))]
    yield 5, "held twice", [(2, diagonal)]
    yield 5, "variable timing", [(1, BLANK), (3, diagonal), (8, diagonal), (2, BLANK)]
    for name in ("spark", "harbor", "sprout", "launch"):
        yield 5, name, art(read(FILMS / (name + ".txt")))
    rng = random.Random(808)
    for trial in range(1, 9):
        row = list(BLANK)
        frames = []
        for _ in range(12):
            for y in rng.sample(range(8), rng.randint(0, 8)):
                row[y] ^= rng.randint(1, 255)
            frames.append((rng.randint(1, 8), tuple(row)))
        yield 5, f"mixed changes {trial}", frames
    # Every packet changes all eight rows and holds the longest possible time.
    yield 5, "full reel", [(8, (85 if i % 2 else 170,) * 8) for i in range(32)]


def check(program, through):
    passed = 0
    for stage, name, frames in cases():
        if stage > through:
            break
        try:
            compare(program, frames)
        except ValueError:
            print(f"Milestone {stage} failed on {name}.", file=sys.stderr)
            if len(frames) <= 4:
                print("Replay this input in the debugger.", file=sys.stderr)
                print(pack(frames), file=sys.stderr)
            raise
        passed += 1
    noun = "case" if passed == 1 else "cases"
    print(f"Passed {passed} {noun} through milestone {through}.")


def capture(program, drawings, hold):
    """Create storyboard source with a student's lesson 30 controller."""
    if len(drawings) > MAX_PACKETS:
        raise ValueError("Capture up to 32 drawings at once.")
    result = []
    for path in drawings:
        try:
            rows = simulate(program, draw.encode(read(path)))
            if len(rows) != 8:
                raise ValueError(f"Expected 8 output rows from the controller, got {len(rows)}.")
            result.append(f"frame {hold}\n" + picture_text(rows))
        except ValueError as error:
            raise ValueError(f"{path} failed. {error}") from None
    return "\n\n".join(result)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    show = commands.add_parser("show", help="view artwork or your decoder's checked frames")
    show.add_argument("film", type=Path)
    show.add_argument("--asm", type=Path, help="play the output of this RV32I decoder")
    packer = commands.add_parser("pack", help="print decimal input or save packed bytes")
    packer.add_argument("film", type=Path)
    packer.add_argument("--save", type=Path, help="write a new binary file instead of printing")
    unpack = commands.add_parser("unpack", help="print runner input from a packed binary file")
    unpack.add_argument("file", type=Path)
    view = commands.add_parser("view", help="view a saved decoder output file")
    view.add_argument("file", type=Path)
    for sub in (show, view):
        sub.add_argument("--live", action="store_true", help="play once at four ticks per second")
    tests = commands.add_parser("check", help="run cumulative decoder checks")
    tests.add_argument("program", type=Path, help="RV32I decoder")
    tests.add_argument("milestone", type=int, choices=range(1, 6), nargs="?", default=5)
    record = commands.add_parser("capture", help="turn lesson 30 drawings into film source")
    record.add_argument("controller", type=Path, help="your lesson 30 controller")
    record.add_argument("drawings", type=Path, nargs="+")
    record.add_argument("--hold", type=int, choices=range(1, 9), default=2)
    args = parser.parse_args()
    try:
        if args.command == "check":
            check(runner.assemble(read(args.program)), args.milestone)
        elif args.command == "capture":
            controller = runner.assemble(read(args.controller))
            print(capture(controller, args.drawings, args.hold))
        elif args.command == "unpack":
            print(decimal(args.file.read_bytes()))
        elif args.command == "view":
            values = [runner.number(s.strip(), 0, 255, decimal=True)
                      for s in read(args.file).splitlines()]
            display(unpack_rows(values), args.live)
        else:
            frames = art(read(args.film))
            if args.command == "pack":
                if args.save is None:
                    print(pack(frames))
                else:
                    data = encode(frames)
                    with args.save.open("xb") as out:
                        out.write(data)
                    print(f"Saved {len(data)} bytes to {args.save}.")
                return
            if args.asm is None:
                pictures = ticks(frames)
            else:
                pictures = compare(runner.assemble(read(args.asm)), frames)
                print("Decoder matches the storyboard.")
            packet = "packet" if len(frames) == 1 else "packets"
            tick = "tick" if len(pictures) == 1 else "ticks"
            print(f"{len(frames)} {packet}, {len(pictures)} {tick}, "
                  f"{len(encode(frames))} packed bytes vs {8 * len(pictures)} raw bytes.")
            display(pictures, args.live)
    except (OSError, ValueError) as error:
        sys.exit(str(error))
    except KeyboardInterrupt:
        sys.exit("Playback stopped.")


if __name__ == "__main__":
    main()
