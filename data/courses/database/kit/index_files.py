"""Provided storage layer for INDEX_PROJECT.md. Python 3.9+, standard library."""
from contextlib import contextmanager
from pathlib import Path
from struct import Struct
from tempfile import NamedTemporaryFile
from typing import NamedTuple
import os

SIZE = 64
IMAGE = Struct("<4sIH")         # SD01, sequence, page count
RECORD = Struct("<HHB")        # key, stock, label length
HEADER = Struct("<4sIHHHH")    # SX01, sequence, pages, keys, root, node count
NODE = Struct("<cBH")          # kind, used entries, next leaf (0 for none)
ENTRY = {b"L": Struct("<HHB"), b"I": Struct("<HH")}
CAPACITY = {kind: (SIZE - NODE.size) // item.size for kind, item in ENTRY.items()}


class Invalid(ValueError):
    """An invariant of the two files was violated."""


def check(condition, message):
    if not condition:
        raise Invalid(message)


class Node(NamedTuple):
    kind: bytes
    next_leaf: int
    entries: list


class Header(NamedTuple):
    sequence: int
    pages: int
    keys: int
    root: int
    count: int


def read_at(handle, offset, length):
    handle.seek(offset)
    data = handle.read(length)
    check(len(data) == length, f"Short read at byte {offset}")
    return data


def decode_page(page):
    """A separate decoder so the project also runs before rules.py is complete."""
    check(len(page) == SIZE, "Short page")
    version, slots, stored_edge, live = page[:4]
    check(version == 1 and slots <= 30, "Invalid page header")
    directory_end = 4 + 2 * slots
    edge = SIZE
    rows = {}
    for slot in range(slots):
        start = 4 + 2 * slot
        offset, length = page[start:start + 2]
        if offset == length == 0:
            continue
        check(6 <= length <= 25 and offset + length == edge and offset >= directory_end,
              f"Invalid payload boundary at slot {slot}")
        key, stock, letters = RECORD.unpack_from(page, offset)
        label = page[offset + RECORD.size:edge]
        check(key > 0 and letters == len(label) and all(97 <= b <= 122 for b in label),
              f"Invalid record in slot {slot}")
        rows[slot] = (key, stock, label.decode("ascii"))
        edge = offset
    check(stored_edge == edge and live == len(rows), "Incorrect page summary")
    check(not any(page[directory_end:edge]), "Nonzero page gap")
    return rows


class Checkpoint:
    """A read-only SD01 stream. Count logical 64-byte reads, excluding the header."""

    def __init__(self, handle):
        self.handle = handle
        self.reads = 0
        magic, self.sequence, self.pages = IMAGE.unpack(read_at(handle, 0, IMAGE.size))
        check(magic == b"SD01", "Expected an SD01 checkpoint")
        check(handle.seek(0, 2) == IMAGE.size + SIZE * self.pages, "Wrong checkpoint size")

    def read(self, page):
        check(0 <= page < self.pages, f"Page {page} out of range")
        self.reads += 1
        return decode_page(read_at(self.handle, IMAGE.size + SIZE * page, SIZE))

    def entries(self):
        """Each result is a unique key and its physical page and slot."""
        result = []
        keys = set()
        for page in range(self.pages):
            for slot, (key, _, _) in self.read(page).items():
                check(key not in keys, f"Duplicate checkpoint key {key}")
                keys.add(key)
                result.append((key, page, slot))
        return result

    def resolve(self, entry):
        key, page, slot = entry
        row = self.read(page).get(slot)
        check(row is not None and row[0] == key, f"Wrong address for key {key}")
        return row


class Blocks:
    """Index block 0 holds the header. The remaining blocks have IDs 1..count."""

    def __init__(self, handle):
        self.handle = handle
        self.reads = 0
        raw = read_at(handle, 0, SIZE)
        magic, *fields = HEADER.unpack_from(raw)
        check(magic == b"SX01" and not any(raw[HEADER.size:]), "Invalid index header")
        self.header = Header(*fields)
        check(handle.seek(0, 2) == SIZE * (1 + self.header.count), "Wrong index size")

    def read(self, number):
        check(1 <= number <= self.header.count, f"Block {number} out of range")
        self.reads += 1
        return read_at(self.handle, SIZE * number, SIZE)


def write_blocks(handle, sequence, pages, keys, nodes):
    """For this layout the final block is the root. Empty files use root zero."""
    count = len(nodes)
    check(0 <= count <= 65535 and 0 <= keys <= 65535, "Index too large")
    header = HEADER.pack(b"SX01", sequence, pages, keys, count, count)
    handle.write(header.ljust(SIZE, b"\x00"))
    for block in nodes:
        check(len(block) == SIZE, "Every node must occupy exactly 64 bytes")
        handle.write(block)


def publish(checkpoint, destination, methods):
    """Build, audit the temporary file, then replace only the derived index."""
    path = Path(destination)
    check(path.name == "shelf.sxi" and not path.is_symlink(), "Expected a private shelf.sxi")
    entries = checkpoint.entries()
    nodes = methods.build(entries)
    pending = NamedTemporaryFile(dir=path.parent, delete=False)
    temporary = Path(pending.name)
    try:
        with pending as out:
            write_blocks(out, checkpoint.sequence, checkpoint.pages, len(entries), nodes)
            out.flush()
            os.fsync(out.fileno())
            blocks = Blocks(out)
            methods.audit(checkpoint, blocks)
        os.replace(temporary, path)
        return blocks.header
    finally:
        temporary.unlink(missing_ok=True)


SAMPLE = b"Seed Shelf index sample v1\n"
PRACTICE = b"Seed Shelf teaching files v1\n"


def make_sample(folder, count=185):
    """Generate valid SD01 pages in reverse key order. Leave a hole after slot 0."""
    check(0 <= count <= 32767, "Choose 0 to 32767 packets")
    folder = Path(folder)
    folder.mkdir()  # Explicitly refuse to overwrite an existing experiment.
    with (folder / "shelf.bin").open("xb") as out:
        out.write(IMAGE.pack(b"SD01", 7, (count + 3) // 4))
        for first in range(count, 0, -4):
            page = bytearray(SIZE)
            edge = SIZE
            live = min(first, 4)
            for position in range(live):
                number = first - position
                label = (b"rye", b"oat", b"pea", b"mint")[number % 4]
                body = RECORD.pack(2 * number, number % 7, len(label)) + label
                edge -= len(body)
                page[edge:edge + len(body)] = body
                slot = (0, 2, 3, 4)[position]
                page[4 + 2 * slot:6 + 2 * slot] = bytes([edge, len(body)])
            page[:4] = bytes([1, 1 if live == 1 else live + 1, edge, live])
            out.write(page)
    (folder / "shelf.log").write_bytes(b"")
    (folder / "FORMAT").write_bytes(SAMPLE)


def owned_file(folder, name):
    path = folder / name
    check(path.is_file() and not path.is_symlink(), f"Expected a regular {name} file")
    return path


@contextmanager
def open_image(folder, practice=False):
    """No log replay here. The offline tool only indexes a complete, quiet image."""
    folder = Path(folder)
    check(folder.is_dir() and not folder.is_symlink(), "Create the sample or practice folder first")
    marker = owned_file(folder, "FORMAT")
    check(marker.read_bytes() == (PRACTICE if practice else SAMPLE), "Wrong practice folder")
    check(owned_file(folder, "shelf.log").stat().st_size == 0,
          "Journal is not empty. Use the shelf shell to recover, CHECKPOINT and QUIT first.")
    with owned_file(folder, "shelf.bin").open("rb") as handle:
        yield Checkpoint(handle)
