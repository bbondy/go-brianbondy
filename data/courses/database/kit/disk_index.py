"""Your implementation for INDEX_PROJECT.md. Keep these interfaces."""
from index_files import CAPACITY, ENTRY, NODE, SIZE, Node, check


def pack(node):
    """1. Validate one Node, then return one 64-byte block."""
    raise NotImplementedError("Milestone 1: pack")


def unpack(block):
    """1. Decode a valid block to a Node or raise index_files.Invalid."""
    raise NotImplementedError("Milestone 1: unpack")


def build(entries):
    """2. Return packed blocks in ID order. Do not include the header."""
    raise NotImplementedError("Milestone 2: build")


def lower(entries, key):
    """3. First entry with field zero >= key, or len(entries). Return its index."""
    raise NotImplementedError("Milestone 3: lower")


def seek(blocks, key):
    """3. Return (block ID, leaf Node) or None if no key can be large enough."""
    raise NotImplementedError("Milestone 3: seek")


def scan(checkpoint, blocks, low, high):
    """4. Yield (key, stock, label) rows in increasing, inclusive key order."""
    raise NotImplementedError("Milestone 4: scan")


def get(checkpoint, blocks, key):
    """4. Return the row tuple or None."""
    raise NotImplementedError("Milestone 4: get")


def audit(checkpoint, blocks):
    """5. Prove agreement without calling build. Return the height or raise Invalid."""
    raise NotImplementedError("Milestone 5: audit")
