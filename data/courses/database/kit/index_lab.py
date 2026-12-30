"""Build and inspect a Seed Shelf index. Run index_lab.py --help."""
import argparse
from pathlib import Path
from random import Random
import sys
from tempfile import TemporaryDirectory

from index_files import Blocks, Invalid, check, make_sample, open_image, owned_file, publish

HOME = Path(__file__).resolve().parent


def implementation(solution):
    if solution:
        import disk_index_solution as methods
    else:
        import disk_index as methods
    return methods


def describe(blocks, height):
    h = blocks.header
    print(f"Verified sequence {h.sequence}. Pages = {h.pages}, keys = {h.keys}, "
          f"nodes = {h.count}, root = {h.root}, height = {height}")


def inspect(methods, blocks, number):
    node = methods.unpack(blocks.read(number))
    print(f"Block {number} at byte {64 * number}, {node.kind.decode()}, next {node.next_leaf}")
    print(*node.entries, sep="\n")


def show_reads(image, blocks):
    print(f"Query reads only: index blocks = {blocks.reads}, data pages = {image.reads}")


def benchmark(methods, image, blocks, trials):
    # Obtain the workload outside the two measurements. Use a repeatable seed.
    keys = [key for key, _, _ in image.entries()]
    check(keys, "The benchmark needs at least one packet")
    random = Random(71)
    probes = [random.choice(keys) for _ in range(trials)]

    image.reads = blocks.reads = 0
    indexed = [methods.get(image, blocks, key) for key in probes]
    print(f"Successful point queries = {trials}, no page cache")
    show_reads(image, blocks)

    image.reads = 0
    for key, expected in zip(probes, indexed):
        found = None
        for page in range(image.pages):
            for row in image.read(page).values():
                if row[0] == key:
                    found = row
                    break
            if found:
                break
        check(found is not None and found == expected, f"Results disagree for key {key}")
    print(f"Sequential data page reads = {image.reads}. All rows agree.")


def execute(methods, image, folder, args):
    if args.command == "build":
        header = publish(image, folder / "shelf.sxi", methods)
        print(f"Published shelf.sxi. Nodes = {header.count}, keys = {header.keys}")
        return

    with owned_file(folder, "shelf.sxi").open("rb") as handle:
        blocks = Blocks(handle)
        height = methods.audit(image, blocks)
        describe(blocks, height)
        image.reads = blocks.reads = 0
        if args.command == "inspect":
            inspect(methods, blocks, args.number)
        elif args.command == "bench":
            benchmark(methods, image, blocks, args.trials)
        elif args.command == "get":
            print(methods.get(image, blocks, args.key))
            show_reads(image, blocks)
        elif args.command == "range":
            for row in methods.scan(image, blocks, args.low, args.high):
                print(row)
            show_reads(image, blocks)


def demo(methods):
    with TemporaryDirectory() as temp:
        folder = Path(temp) / "demo"
        make_sample(folder)
        with open_image(folder) as image:
            path = folder / "shelf.sxi"
            publish(image, path, methods)
            with path.open("rb") as handle:
                blocks = Blocks(handle)
                describe(blocks, methods.audit(image, blocks))
                inspect(methods, blocks, blocks.header.root)
                for lo, hi in [(360, 360), (361, 361), (358, 364)]:
                    image.reads = blocks.reads = 0
                    print(f"Range {lo} through {hi}", list(methods.scan(image, blocks, lo, hi)))
                    show_reads(image, blocks)
                benchmark(methods, image, blocks, 32)


def key(text):
    value = int(text)
    if not 1 <= value <= 65535:
        raise argparse.ArgumentTypeError("Use a value from 1 to 65535")
    return value


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--solution", action="store_true", help="use the reference implementation")
    parser.add_argument("--practice", action="store_true", help="use a closed, checkpointed practice shelf")
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("demo", help="run the worked example in a temporary folder")
    sample = commands.add_parser("sample", help="create a new index-sample folder once")
    sample.add_argument("--rows", type=int, default=185, help="0 to 32767, default 185")
    commands.add_parser("build", help="build, audit and replace only shelf.sxi")
    commands.add_parser("audit", help="check every node against the checkpoint")
    commands.add_parser("inspect", help="decode one index block").add_argument("number", type=key)
    commands.add_parser("get", help="look up one key").add_argument("key", type=key)
    span = commands.add_parser("range", help="inclusive range in key order")
    span.add_argument("low", type=key)
    span.add_argument("high", type=key)
    bench = commands.add_parser("bench", help="count page reads for repeated searches")
    bench.add_argument("--trials", type=int, default=32)
    args = parser.parse_args()
    if args.command in ("sample", "demo") and args.practice:
        parser.error("Sample and demo never use the practice folder")
    if args.command == "bench" and not 1 <= args.trials <= 1000:
        parser.error("Choose 1 to 1000 trials")

    methods = implementation(args.solution)
    folder = HOME / ("seed-shelf-practice" if args.practice else "index-sample")
    if args.command == "sample":
        make_sample(folder, args.rows)
        print("Created", folder)
    elif args.command == "demo":
        demo(methods)
    else:
        with open_image(folder, args.practice) as image:
            execute(methods, image, folder, args)


if __name__ == "__main__":
    try:
        main()
    except (Invalid, OSError, NotImplementedError) as error:
        sys.exit(str(error))
