"""One complete solution for INDEX_PROJECT.md. See the walkthrough before reading."""
from index_files import CAPACITY, ENTRY, NODE, SIZE, Node, check


def pack(node):
    kind, link, entries = node
    check(kind in ENTRY, "Unknown node kind")
    check(1 <= len(entries) <= CAPACITY[kind], "Wrong node occupancy")
    check(0 <= link <= 65535 and (kind == b"L" or link == 0), "Invalid leaf link")
    result = bytearray(SIZE)
    NODE.pack_into(result, 0, kind, len(entries), link)
    offset = NODE.size
    previous = 0
    for entry in entries:
        check(len(entry) == (3 if kind == b"L" else 2), "Wrong entry width")
        key, pointer = entry[:2]
        check(previous < key <= 65535, "Expected strictly increasing positive keys")
        if kind == b"L":
            check(0 <= pointer < 65535 and 0 <= entry[2] < 30, "Impossible page or slot")
        else:
            check(1 <= pointer <= 65535, "Invalid child ID")
        ENTRY[kind].pack_into(result, offset, *entry)
        previous = key
        offset += ENTRY[kind].size
    return bytes(result)


def unpack(block):
    check(len(block) == SIZE, "Wrong node size")
    kind, count, link = NODE.unpack_from(block)
    check(kind in ENTRY and 1 <= count <= CAPACITY[kind], "Invalid node header")
    item = ENTRY[kind]
    end = NODE.size + count * item.size
    node = Node(kind, link, list(item.iter_unpack(block[NODE.size:end])))
    # Reuse the field checks. Re-encoding also exposes nonzero unused bytes.
    check(pack(node) == block, "Invalid node padding")
    return node


def groups(items, width):
    for start in range(0, len(items), width):
        yield items[start:start + width]


def build(entries):
    rows = sorted(entries)
    check(all(a[0] < b[0] for a, b in zip(rows, rows[1:])), "Duplicate key")
    nodes = []
    level = []  # Pairs of (maximum key in a subtree, root block of that subtree).
    width = CAPACITY[b"L"]
    for batch in groups(rows, width):
        number = len(nodes) + 1
        following = number + 1 if number * width < len(rows) else 0
        nodes.append(pack(Node(b"L", following, batch)))
        level.append((batch[-1][0], number))

    while len(level) > 1:
        parents = []
        for batch in groups(level, CAPACITY[b"I"]):
            nodes.append(pack(Node(b"I", 0, batch)))
            parents.append((batch[-1][0], len(nodes)))
        level = parents
    return nodes


def lower(entries, key):
    left, right = 0, len(entries)
    while left < right:
        middle = (left + right) // 2
        if entries[middle][0] < key:
            left = middle + 1
        else:
            right = middle
    return left


def seek(blocks, key):
    number = blocks.header.root
    while number:
        node = unpack(blocks.read(number))
        position = lower(node.entries, key)
        if position == len(node.entries):
            return None
        if node.kind == b"L":
            return number, node
        child = node.entries[position][1]
        check(child < number, "Child must precede its parent")
        number = child
    return None


def scan(checkpoint, blocks, low, high):
    if low > high:
        return
    found = seek(blocks, low)
    if found is None:
        return
    number, leaf = found
    start = lower(leaf.entries, low)
    while True:
        for entry in leaf.entries[start:]:
            if entry[0] > high:
                return
            yield checkpoint.resolve(entry)
            if entry[0] == high:
                return
        if not leaf.next_leaf:
            return
        check(leaf.next_leaf > number, "Leaf links must move forward")
        number = leaf.next_leaf
        leaf = unpack(blocks.read(number))
        check(leaf.kind == b"L", "Expected another leaf")
        start = 0


def get(checkpoint, blocks, key):
    return next(scan(checkpoint, blocks, key, key), None)


def audit(checkpoint, blocks):
    """Verify the prescribed shape level by level using a separate data scan."""
    header = blocks.header
    check(header.sequence == checkpoint.sequence and header.pages == checkpoint.pages,
          "Index describes another checkpoint")
    rows = sorted(checkpoint.entries())
    check(header.keys == len(rows), "Wrong key count")
    check(header.root == header.count, "Root must be the last block")
    if not rows:
        check(header.count == 0, "Empty checkpoint has a nonempty tree")
        return 0

    # A level consumes an exact list of required entries. Derive the next list
    # from the actual high keys and block IDs encountered during this audit.
    expected = rows
    kind = b"L"
    height = number = 0
    while True:
        height += 1
        parents = []
        cursor = 0
        while cursor < len(expected):
            number += 1
            node = unpack(blocks.read(number))
            end = min(cursor + CAPACITY[kind], len(expected))
            check(node.kind == kind, f"Wrong kind in block {number}")
            check(node.entries == expected[cursor:end], f"Wrong entries in block {number}")
            link = number + 1 if kind == b"L" and end < len(expected) else 0
            check(node.next_leaf == link, f"Wrong leaf link in block {number}")
            parents.append((node.entries[-1][0], number))
            cursor = end
        if len(parents) == 1:
            check(number == header.root, "Unreachable blocks after the root")
            return height
        expected = parents
        kind = b"I"
