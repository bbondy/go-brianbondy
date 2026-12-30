"""Cumulative checks for the optional project. No completed rules.py required."""
import argparse
from bisect import bisect_left
from contextlib import contextmanager
from io import BytesIO
from pathlib import Path
from random import Random
import sys
from tempfile import TemporaryDirectory

from index_files import (Blocks, Checkpoint, Header, Invalid, Node, make_sample,
                         open_image, publish, write_blocks)
from index_lab import implementation


@contextmanager
def rejects(description):
    try:
        yield
    except Invalid:
        return
    raise AssertionError("Expected Invalid for " + description)


def sample_bytes(size):
    with TemporaryDirectory() as temp:
        folder = Path(temp) / "sample"
        make_sample(folder, size)
        return (folder / "shelf.bin").read_bytes()


def fixture(m, size=185):
    image = Checkpoint(BytesIO(sample_bytes(size)))
    raw = BytesIO()
    write_blocks(raw, image.sequence, image.pages, size, m.build(image.entries()))
    image.reads = 0
    return image, Blocks(raw)


def codec(m):
    leaf = Node(b"L", 9, [(5, 0, 0), (258, 456, 29)])
    literal = bytes.fromhex("4c 02 0900 0500 0000 00 0201 c801 1d").ljust(64, b"\x00")
    assert m.pack(leaf) == literal, "Check byte order, count and padding"
    assert m.unpack(literal) == leaf
    inner = Node(b"I", 0, [(31, 2), (65535, 259)])
    literal = bytes.fromhex("49 02 0000 1f00 0200 ffff 0301").ljust(64, b"\x00")
    assert m.pack(inner) == literal and m.unpack(literal) == inner
    for node in (Node(b"I", 0, [(i, i) for i in range(1, 16)]),
                 Node(b"L", 0, [(i, 65534, 0) for i in range(1, 13)])):
        assert len(m.pack(node)) == 64 and m.unpack(m.pack(node)) == node
    for node in (Node(b"Z", 0, []), Node(b"L", 0, []), Node(b"I", 1, [(1, 2)]),
                 Node(b"I", 0, [(4, 1), (4, 2)]), Node(b"L", 0, [(1, 65535, 0)]),
                 Node(b"L", 0, [(2, 0, 30)]), Node(b"I", 0, [(0, 1)]),
                 Node(b"L", 0, [(i, 0, 0) for i in range(1, 14)])):
        with rejects(str(node)):
            m.pack(node)
    for bad in (literal[:-1], literal + b"\0", b"?" + literal[1:], literal[:-1] + b"\1",
                b"I\x10" + literal[2:], b"L\0" + literal[2:],
                literal[:6] + b"\0\0" + literal[8:]):
        with rejects(f"damaged node {bad[:8].hex()}"):
            m.unpack(bad)


def levels(m):
    for count, sizes in [(0, []), (1, [1]), (12, [1]), (13, [2, 1]),
                         (180, [15, 1]), (181, [16, 2, 1]), (185, [16, 2, 1]),
                         (2700, [225, 15, 1]), (2701, [226, 16, 2, 1])]:
        entries = [(i, i // 4, i % 4) for i in range(count, 0, -1)]
        nodes = m.build(entries[:])
        assert len(nodes) == sum(sizes), f"Wrong shape for {count} keys"
        rows = []
        for i, block in enumerate(nodes, 1):
            node = m.unpack(block)
            if i <= sizes[0]:
                assert node.kind == b"L" and node.next_leaf == (i + 1 if i < sizes[0] else 0)
                rows.extend(node.entries)
            else:
                assert node.kind == b"I" and node.next_leaf == 0
                for high, child in node.entries:
                    assert child < i and m.unpack(nodes[child - 1]).entries[-1][0] == high
        assert rows == sorted(entries), "Every address must travel with its key"
    _, blocks = fixture(m)
    assert blocks.header == Header(7, 47, 185, 19, 19)
    assert m.unpack(blocks.read(19)) == Node(b"I", 0, [(360, 17), (370, 18)])
    assert m.unpack(blocks.read(18)) == Node(b"I", 0, [(370, 16)])
    with rejects("a duplicate split across two leaves"):
        m.build([(i, 0, 0) for i in range(1, 13)] + [(12, 1, 0)])


def routing(m):
    rng = Random(13)
    for width in range(16):
        keys = sorted(rng.sample(range(1, 75), width))
        entries = [(key, 7) for key in keys]
        for probe in range(1, 80):
            assert m.lower(entries, probe) == bisect_left(keys, probe), (keys, probe)
    _, blocks = fixture(m)
    for probe, target in ((1, 1), (24, 1), (25, 2), (360, 15),
                          (361, 16), (370, 16), (371, None)):
        blocks.reads = 0
        result = m.seek(blocks, probe)
        if target is None:
            assert result is None and blocks.reads == 1
        else:
            assert result[0] == target and result[1].kind == b"L", probe
            assert blocks.reads == 3, "Visit exactly one node per level"
    _, blocks = fixture(m, 0)
    assert m.seek(blocks, 65535) is None and blocks.reads == 0


def queries(m):
    rng = Random(33)
    for size in (0, 1, 11, 12, 13, 180, 181, 185, 2701):
        image, blocks = fixture(m, size)
        rows = sorted(row for page in range(image.pages) for row in image.read(page).values())
        expected = {row[0]: row for row in rows}
        for key in (1, 2, 24, 25, 359, 360, 361, 362, 370, 65535):
            image.reads = 0
            assert m.get(image, blocks, key) == expected.get(key), (size, key)
            assert image.reads == int(key in expected), "Read data only for a match"
        intervals = [(2, 1), (1, 65535), (24, 24), (361, 361), (358, 364)]
        intervals += [(rng.randint(1, 2 * size + 1), rng.randint(1, 2 * size + 1))
                      for _ in range(15)]
        for low, high in intervals:
            observed = list(m.scan(image, blocks, low, high))
            assert observed == [row for row in rows if low <= row[0] <= high], (size, low, high)
    image, blocks = fixture(m)
    assert m.get(image, blocks, 360) == (360, 5, "rye")
    assert (blocks.reads, image.reads) == (3, 1)
    blocks.reads = image.reads = 0
    assert len(list(m.scan(image, blocks, 358, 364))) == 4
    assert blocks.reads == 4, "Follow the leaf link instead of seeking for every key"


def verification(m):
    for size, height in [(0, 0), (12, 1), (13, 2), (180, 2), (181, 3), (2701, 4)]:
        assert m.audit(*fixture(m, size)) == height
    image, blocks = fixture(m)
    clean = blocks.handle.getvalue()
    for label, offset, change in (
        ("sequence", 4, 8), ("page count", 8, 46), ("key count", 10, 184),
        ("root", 12, 17), ("header padding", 40, 1),
        ("skipped leaf", 64 + 2, 3), ("self link", 64 + 2, 1),
        ("wrong page", 64 + 6, 0), ("hole", 64 + 8, 1),
        ("plausible but false maximum", 19 * 64 + 4, 103),
        ("root points to itself", 19 * 64 + 6, 19),
        ("shared child", 19 * 64 + 10, 17),
    ):
        bad = bytearray(clean)
        assert bad[offset] != change
        bad[offset] = change
        with rejects(label):
            m.audit(image, Blocks(BytesIO(bad)))
    extra = bytearray(clean + clean[-64:])
    extra[12] = extra[14] = 20  # Internally consistent file length. One spare root.
    for blob in (clean[:-1], clean + bytes(64), extra):
        with rejects("truncation or unreachable blocks"):
            m.audit(image, Blocks(BytesIO(blob)))
    changed = bytearray(sample_bytes(185))
    changed[10 + changed[14]] = 115  # First key 370 becomes 371. Same size and sequence.
    with rejects("same header, different checkpoint keys"):
        m.audit(Checkpoint(BytesIO(changed)), blocks)

    with TemporaryDirectory() as temp:
        folder = Path(temp) / "trial"
        make_sample(folder)
        path = folder / "shelf.sxi"
        with open_image(folder) as current:
            publish(current, path, m)
            assert path.read_bytes() == clean
            # Model a bug in the writer. Publication must leave the last good file alone.
            class Broken:
                build = staticmethod(lambda entries: [bytes(64)])
                audit = staticmethod(m.audit)
            with rejects("publishing a damaged index"):
                publish(current, path, Broken)
            assert path.read_bytes() == clean
        (folder / "shelf.log").write_bytes(b"B 8\n")
        with rejects("unfinished journal"):
            with open_image(folder):
                pass


def engine(m):
    """Optional. Exercise completed Seed Shelf rules only in a temporary folder."""
    from shelf import Shelf

    rng = Random(71)
    keys = [1, 255, 256, 65535] + rng.sample(range(257, 65535), 188)
    catalogue = {}
    with TemporaryDirectory() as temp:
        folder = Path(temp) / "practice"
        path = folder / "shelf.sxi"
        for cycle in range(8):
            store = Shelf(folder)
            store.begin()
            # A guaranteed change per cycle, including a present row with zero stock.
            catalogue[1] = (1, cycle, "flax")
            store.stage(["P", *catalogue[1]])
            changed = keys[1:] if cycle == 0 else rng.sample(keys[1:], 64)
            for key in changed:
                if cycle and rng.randrange(4) == 0:
                    catalogue.pop(key, None)
                    store.stage(["D", key])
                else:
                    quantity = rng.choice([0, 65535, rng.randrange(65536)])
                    label = rng.choice(["a", "basil", "dandelion", "z" * 20])
                    catalogue[key] = (key, quantity, label)
                    store.stage(["P", *catalogue[key]])
            store.commit()
            with rejects("committed journal has newer rows"):
                with open_image(folder, practice=True):
                    pass
            store.checkpoint()
            snapshot = store.snapshot.read_bytes()
            with open_image(folder, practice=True) as image:
                if cycle:
                    with path.open("rb") as old:
                        with rejects("last cycle's index is stale"):
                            m.audit(image, Blocks(old))
                publish(image, path, m)
                with path.open("rb") as stream:
                    blocks = Blocks(stream)
                    m.audit(image, blocks)
                    for key in keys:
                        assert m.get(image, blocks, key) == catalogue.get(key), (cycle, key)
                    for low, high in [(1, 65535), (255, 256), (7000, 19000)]:
                        rows = list(m.scan(image, blocks, low, high))
                        assert rows == [tuple(row) for row in store.index.scan(low, high)]
            assert store.snapshot.read_bytes() == snapshot and store.journal.read_bytes() == b""
            reopened = Shelf(folder)
            assert [tuple(row) for row in reopened.index.scan()] == sorted(catalogue.values())


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("milestone", type=int, nargs="?", choices=range(1, 6), default=5)
    parser.add_argument("--solution", action="store_true")
    parser.add_argument("--engine", action="store_true", help="compare with a completed rules.py")
    args = parser.parse_args()
    if args.engine and args.milestone != 5:
        parser.error("The engine comparison needs all five milestones")
    if not __debug__:
        sys.exit("Run without -O so assertions are active.")
    methods = implementation(args.solution)
    for number, test in enumerate((codec, levels, routing, queries, verification), 1):
        try:
            test(methods)
        except NotImplementedError as error:
            sys.exit(str(error))
        print(f"Passed {number}. {test.__name__}")
        if number == args.milestone:
            break
    if args.engine:
        try:
            engine(methods)
        except NotImplementedError as error:
            sys.exit(str(error))
        print("Passed eight checkpoint cycles against the completed engine")
