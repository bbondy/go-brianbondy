"""Offline practice for Seed Shelf. Generate one reproducible input and answer."""
import json
import random
import re
import string
import struct


_MAX_SEQ = 2**32 - 1
_LABELS = ("pea", "peach", "oat", "bean", "basil", "rye", "mint", "flax", "a", "z")


def _word(r, minimum=0):
    if r.randrange(3):
        return r.randint(minimum, 65535)
    return r.choice([minimum, 1, 255, 256, 257, 65280, 65535])


def _sequence(r, minimum=1, margin=0):
    maximum = _MAX_SEQ - margin
    return r.choice([minimum, maximum, 256, 65536, r.randint(minimum, maximum),
                     r.randint(minimum, 999)])


def _label(r, length=None):
    if length is None:
        if r.randrange(2):
            return r.choice(_LABELS)
        length = r.choice([1, 20, r.randint(2, 10)])
    return "".join(r.choice(string.ascii_lowercase) for _ in range(length))


def _row(r, key=None, length=None):
    return [key if key is not None else _word(r, 1), _word(r), _label(r, length)]


def _keys(r, count):
    """Distinct numeric keys, often straddling a decimal or byte boundary."""
    pool = r.sample(range(1, 65536), count)
    if count and r.randrange(2):
        special = [1, 9, 10, 99, 100, 255, 256, 257, 65535]
        pinned = r.sample(special, r.randint(1, min(count, 5)))
        pool = list(dict.fromkeys(pinned + pool))[:count]
    r.shuffle(pool)
    return pool


def _table(r, count):
    names = r.sample(_LABELS, r.randint(1, 4)) + [_label(r)]
    return [[key, r.choice([0, 65535, _word(r)]), r.choice(names)] for key in _keys(r, count)]


def _record(row):
    key, stock, label = row
    return struct.pack("<HHB", key, stock, len(label)) + label.encode("ascii")


def _raw(r, count):
    return bytes(r.randrange(256) for _ in range(count))


def _status(r):
    key, stock, label = _row(r)
    # Mix isolated failures with rows that test which complaint comes first.
    if r.randrange(4) == 0:
        key = r.choice([0, -1, 65536, -100000, r.randint(65536, 100000)])
    if r.randrange(3) == 0:
        stock = r.choice([-1, 65536, r.randint(-100000, -1), 100000])
    if r.randrange(2) == 0:
        label = r.choice(["", label.upper(), label + "-", " " + label,
                          _label(r, r.randint(21, 40)), label + str(r.randrange(10))])
    result = "ok"
    if not re.fullmatch("[a-z]{1,20}", label):
        result = "label"
    if not 0 <= stock < 65536:
        result = "stock"
    if not 1 <= key < 65536:
        result = "key"
    return [[key, stock, label]], result


def _little(r):
    value = _word(r)
    high, low = divmod(value, 256)
    return [value], f"{low:02x}{high:02x}"


def _encode(r):
    row = _row(r)
    return [row], _record(row).hex()


def _decode(r):
    row = _row(r)
    return [_record(row).hex()], row


def _record_check(r):
    raw = _record(_row(r))
    changes = ["ok", "ok", "ok", "zero key", "short", "long", "alphabet",
               "wrong size", "empty label", "oversize", "noise"]
    mode = r.choice(changes)
    if mode == "zero key":
        raw = b"\0\0" + raw[2:]
    elif mode == "short":
        raw = raw[:r.randrange(len(raw))]
    elif mode == "long":
        raw += _raw(r, r.randint(1, 4))
    elif mode == "alphabet":
        i = r.randrange(5, len(raw))
        raw = raw[:i] + r.choice([b"\xff", b"0", b"Z", b"-"]) + raw[i + 1:]
    elif mode == "wrong size":
        raw = raw[:4] + bytes([raw[4] + r.choice([-1, 1])]) + raw[5:]
    elif mode == "empty label":
        raw = raw[:4] + b"\0"
    elif mode == "oversize":
        raw = raw[:4] + b"\x15" + _label(r, 21).encode("ascii")
    elif mode == "noise":
        raw = _raw(r, r.randint(0, 80))
    valid = (len(raw) >= 5 and raw[:2] != b"\0\0" and len(raw) == 5 + raw[4]
             and re.fullmatch(b"[a-z]{1,20}", raw[5:]) is not None)
    return [raw.hex()], valid


def _summary(r):
    rows = _table(r, r.randint(0, 13))
    result = []
    for label in sorted({row[2] for row in rows}):
        amounts = [stock for _, stock, name in rows if name == label]
        result.append([label, len(amounts), sum(amounts)])
    return [rows], result


def _lengths(r):
    """Allocate a directory first, then spend its remaining space on legal bodies."""
    mode = r.choice(["dense", "sparse", "near full", "holes", "mixed"])
    if mode == "holes":
        return [0] * r.randint(0, 30)
    if mode == "near full":
        # Split all but a few bytes between three records. Reserve enough
        # for the later records to finish within their own length limits.
        count = r.randint(3, 9)
        left = 60 - 2 * count - r.randint(0, 7)
        sizes = [0] * (count - 3)
        for later in (2, 1, 0):
            amount = r.randint(max(6, left - 25 * later), min(25, left - 6 * later))
            sizes.append(amount)
            left -= amount
        r.shuffle(sizes)
        return sizes

    count = r.randint(0, 9)
    remaining = 60 - 2 * count
    sizes = []
    for _ in range(count):
        if remaining < 6:
            if mode == "dense":
                break
            sizes.append(0)
        elif mode != "dense" and r.randrange(2 if mode == "sparse" else 4) == 0:
            sizes.append(0)
        else:
            size = r.randint(6, min(25, remaining))
            sizes.append(size)
            remaining -= size
    return sizes


def _slots(r):
    return [_record(_row(r, length=n - 5)).hex() if n else None for n in _lengths(r)]


def _capacity(r):
    sizes = _lengths(r)
    planned = sizes.index(0) if 0 in sizes else len(sizes)
    count = max(len(sizes), planned + 1)
    body_budget = 64 - (4 + 2 * count)
    return [sizes], [planned, max(0, body_budget - sum(sizes))]


def _insert(r):
    slots = _slots(r)
    proposed = slots[:]
    if None not in proposed:
        proposed.append(None)
    index = proposed.index(None)
    gap = 60 - 2 * len(proposed) - sum(len(v) // 2 for v in slots if v)
    size = r.choice([r.randint(6, 25), max(6, min(25, gap + r.choice([0, 1, -1])))])
    record = _record(_row(r, length=size - 5)).hex()
    proposed[index] = record
    case = [slots, record]
    return case, [index, proposed] if size <= gap else [-1, slots]


def _page(slots):
    """Assemble the directory and the reversed list of live bodies separately."""
    bodies = [bytes.fromhex(text) if text else b"" for text in slots]
    payload = b"".join(reversed(bodies))
    data = bytes([1, len(slots), 64 - len(payload), sum(bool(v) for v in bodies)])
    for i, body in enumerate(bodies):
        end = sum(len(v) for v in bodies[:i + 1])
        data += bytes([64 - end, len(body)]) if body else b"\0\0"
    return data.ljust(64 - len(payload), b"\0") + payload


def _layout_slots(r):
    if r.randrange(7):
        return _slots(r)
    # Physical slots remain distinct even when they contain identical bytes.
    # Two maximum-length records and at most four slots still fit this page.
    body = _record(_row(r)).hex()
    slots = [body, body] + [None] * r.randint(0, 2)
    r.shuffle(slots)
    return slots


def _pack(r):
    slots = _layout_slots(r)
    return [slots], _page(slots).hex()


def _unpack(r):
    slots = _layout_slots(r)
    return [_page(slots).hex()], slots


def _layout_valid(data):
    # Compare against the unique directory implied by this sequence of lengths.
    if len(data) != 64 or data[1] > 30:
        return False
    sizes = list(data[5:4 + 2 * data[1]:2])
    if any(size != 0 and not 6 <= size <= 25 for size in sizes):
        return False
    start = 64 - sum(sizes)
    if start < 4 + 2 * len(sizes):
        return False
    reference = _page(["00" * length if length else None for length in sizes])
    return data[:start] == reference[:start]


def _page_check(r):
    slots = _slots(r)
    data = bytearray(_page(slots))
    mode = r.choice(["ok", "ok", "payload", "version", "offset", "length", "edge",
                     "live", "gap", "too many", "truncated", "extra"])
    if mode == "payload":
        # Contents need not be valid records in a structural page audit.
        data[data[2]:] = _raw(r, 64 - data[2])
    elif mode in ("offset", "length") and slots:
        field = 4 + 2 * r.randrange(len(slots)) + int(mode == "length")
        data[field] ^= 1
    elif mode in ("version", "edge", "live"):
        data[{"version": 0, "edge": 2, "live": 3}[mode]] ^= 1
    elif mode == "too many":
        data[1] = r.randint(31, 255)
    elif mode == "gap" and 4 + 2 * len(slots) < data[2]:
        data[r.randrange(4 + 2 * len(slots), data[2])] = r.randint(1, 255)
    elif mode == "truncated":
        data = data[:r.randrange(64)]
    elif mode == "extra":
        data += _raw(r, r.randint(1, 36))
    return [data.hex()], _layout_valid(data)


def _best_fit(r):
    size = r.randint(6, 25)
    available = [r.randint(0, 58) for _ in range(r.randint(0, 12))]
    mode = r.choice(["tie", "near", "none", "any"])
    if mode == "tie":
        available += [size, size]
    elif mode == "near":
        available += [size - 1, size, size + 1]
    elif mode == "none":
        available = [r.randrange(size) for _ in available]
    r.shuffle(available)
    possible = [room for room in available if room >= size]
    answer = available.index(min(possible)) if possible else len(available)
    return [available, size], answer


def _entries(r):
    keys = _keys(r, r.randint(0, 16))
    return [[key, r.choice([0, 65534, r.randint(1, 99)]), r.randint(0, 29)] for key in keys]


def _partition(r):
    # Vary the page boundaries independently of the keys.
    entries = sorted(_entries(r))
    leaves = []
    while entries:
        width = r.randint(1, 5)
        leaves.append(entries[:width])
        entries = entries[width:]
    return leaves


def _query(r, keys):
    if not keys or r.randrange(4) == 0:
        return _word(r, 1)
    # Includes exact hits and probes either side of a leaf fence.
    target = r.choice([keys[0], keys[-1], r.choice(keys)])
    return max(1, min(65535, target + r.choice([-1, 0, 0, 1])))


def _leaves(r):
    entries = _entries(r)
    width = r.choice([2, r.randint(3, 6), r.randint(2, 64)])
    leaves = []
    for index, item in enumerate(sorted(entries)):
        if index % width == 0:
            leaves.append([])
        leaves[-1].append(item)
    return [entries, width], leaves


def _fences(r):
    leaves = _partition(r)
    return [leaves], [leaf[-1][0] for leaf in leaves]


def _leaf_number(r):
    bounds = sorted(_keys(r, r.randint(0, 22)))
    key = _query(r, bounds)
    # A linear check is enough for these small reference directories.
    eligible = [i for i, bound in enumerate(bounds) if bound >= key]
    return [bounds, key], eligible[0] if eligible else -1


def _locate(r):
    leaf = sorted(_entries(r))
    key = _query(r, [entry[0] for entry in leaf])
    addresses = {k: [page, slot] for k, page, slot in leaf}
    return [leaf, key], addresses.get(key, [])


def _between(r):
    leaves = _partition(r)
    entries = [entry for group in leaves for entry in group]
    keys = [entry[0] for entry in entries]
    upper = [leaf[-1][0] for leaf in leaves]
    a, b = _query(r, upper), _query(r, keys)
    if r.randrange(5) == 0:
        b = a
    low, high = sorted([a, b])
    return [leaves, low, high], [item for item in entries if low <= item[0] <= high]


def _postings(r):
    rows = _table(r, r.randint(0, 13))
    pairs = sorted((label, key) for key, _, label in rows)
    groups = []
    for label, key in pairs:
        if not groups or groups[-1][0] != label:
            groups.append([label, []])
        groups[-1][1].append(key)
    return [rows], groups


def _edit(r, key):
    if r.randrange(3) == 0:
        return ["D", key]
    return ["P", key, _word(r), r.choice(_LABELS)]


def _draft(r, known):
    pool = known + _keys(r, r.randint(1, 4))
    return [_edit(r, r.choice(pool)) for _ in range(r.randint(0, 12))]


def _overlay(rows, edits):
    # Replace the entire matching row, preserving all other keys.
    result = list(rows)
    for op in edits:
        result = [row for row in result if row[0] != op[1]]
        if op[0] == "P":
            result.append(op[1:])
    return sorted(result)


def _last(r):
    edits = _draft(r, [])
    keys = sorted({op[1] for op in edits})
    result = [next(op for op in reversed(edits) if op[1] == key) for key in keys]
    return [edits], result


def _view(r):
    rows = _table(r, r.randint(0, 7))
    edits = _draft(r, [row[0] for row in rows])
    return [rows, edits], _overlay(rows, edits)


def _changes(r):
    before = _table(r, r.randint(0, 8))
    edits = _draft(r, [row[0] for row in before])
    after = _overlay(before, edits) if r.randrange(5) else before[:]
    r.shuffle(after)
    # Compare whole rows to catch label-only changes.
    deleted = [["D", row[0]] for row in before if not any(v[0] == row[0] for v in after)]
    written = [["P"] + row for row in after if row not in before]
    return [before, after], sorted(deleted + written, key=lambda op: op[1])


def _batch(r):
    return [_edit(r, key) for key in sorted(_keys(r, r.randint(1, 5)))]


def _lines(sequence, edits):
    start = f"B {sequence}"
    end = f"C {sequence} {len(edits)}"
    return [start] + [" ".join(map(str, op)) for op in edits] + [end]


def _wire(sequence, edits):
    return "".join(line + "\n" for line in _lines(sequence, edits))


def _write(r):
    number = _sequence(r)
    edits = _batch(r)
    return [number, edits], _wire(number, edits)


def _split(r):
    if r.randrange(2):
        text = _wire(_sequence(r), _batch(r))
        if r.randrange(2):
            text = text[:r.randrange(len(text))]
    else:
        alphabet = "   abc0123?!\"\\()[]-"
        lines = ["".join(r.choice(alphabet) for _ in range(r.randint(0, 12)))
                 for _ in range(r.randint(0, 6))]
        if r.randrange(2):
            lines.insert(r.randint(0, len(lines)), "")
        text = "\n".join(lines)
    pieces = text.split("\n")
    return [text], [pieces[:-1], pieces[-1]]


def _read(r):
    number = _sequence(r)
    edits = _batch(r)
    lines = _lines(number, edits)
    mode = r.choice(["clean"] * 5 + ["order", "repeat", "tag", "space", "noncanonical",
                                    "sequence", "label", "range", "count", "truncate", "empty"])
    if mode == "clean":
        return [lines], [number, edits]
    # Each branch below deliberately violates at least one requirement.
    if mode == "order":
        lines = _lines(number, [["D", 65535], ["D", r.randint(1, 65534)]])
    elif mode == "repeat":
        lines = _lines(number, [edits[0], _edit(r, edits[0][1])])
    elif mode == "tag":
        lines[1] = "X" + lines[1][1:]
    elif mode == "space":
        i = r.randrange(len(lines))
        lines[i] = lines[i].replace(" ", "  ", 1)
    elif mode == "noncanonical":
        lines[0] = f"B 0{number}"
    elif mode == "sequence":
        lines[-1] = f"C {number + 1} {len(edits)}"
    elif mode == "label":
        lines[1] = f"P {edits[0][1]} 0 " + r.choice(["RYE", "pea2", "a" * 21, ""])
    elif mode == "range":
        lines[1] = r.choice(["P 1 65536 rye", "D 0", "D 65536", "P 1 -1 pea"])
    elif mode == "count":
        lines[-1] = f"C {number} {len(edits) - 1}"
    elif mode == "truncate":
        lines = lines[:r.randrange(len(lines))]
    elif mode == "empty":
        lines = _lines(number, [])
    return [lines], None


def _groups(r):
    first = _sequence(r, margin=4)
    groups = [_lines(first + i, _batch(r)) for i in range(r.randint(0, 3))]
    final = _lines(first + len(groups), _batch(r))
    pending = final[:r.randrange(len(final))]
    lines = [line for group in groups for line in group] + pending
    return [lines], [groups, pending]


def _redo(r):
    base = _sequence(r, minimum=0)
    mode = r.choice(["empty", "fresh", "overlap", "stale", "late", "skip", "repeat", "back"])
    start = max(1, base - r.randint(0, 5))
    if mode == "fresh":
        start = base + 1
    elif mode == "late":
        start = min(_MAX_SEQ, base + 2)
    elif mode == "stale":
        start = max(1, base - r.randint(8, 100))
    size = min(_MAX_SEQ - start + 1, r.randint(2, 10))
    numbers = list(range(start, start + size))
    if mode == "empty":
        numbers = []
    if size >= 2 and mode in ("skip", "repeat", "back"):
        pos = r.randrange(1, len(numbers))
        if mode == "skip":
            numbers[pos] = min(_MAX_SEQ, numbers[pos] + 1)
        elif mode == "repeat":
            numbers[pos] = numbers[pos - 1]
        else:
            numbers[pos - 1], numbers[pos] = numbers[pos], numbers[pos - 1]

    if numbers:
        expected = list(range(numbers[0], numbers[0] + len(numbers)))
        if numbers[0] > base + 1 or numbers != expected:
            return [base, numbers], None
    return [base, numbers], [i for i, n in enumerate(numbers) if n > base]


def _pages(r):
    # Keep the serialized cases small while preserving interior and trailing holes.
    pages = []
    for _ in range(r.randint(0, 5)):
        if r.randrange(4):
            page = _slots(r)[:6]
        else:
            page = [None] * r.randint(0, 4)
        pages.append(page)
    return pages


def _retire(r):
    pages = _pages(r)
    valid = [[p, s] for p, slots in enumerate(pages) for s in range(len(slots))]
    addresses = [r.choice(valid) for _ in range(r.randint(0, 10))] if valid else []
    if addresses and r.randrange(2):
        addresses.append(addresses[0])
    new = [[None if [p, s] in addresses else body for s, body in enumerate(slots)]
           for p, slots in enumerate(pages)]
    return [pages, addresses], new


def _snapshot(r):
    number = _sequence(r, minimum=0)
    pages = [_page(_slots(r)) if r.randrange(2) else _raw(r, 64)
             for _ in range(r.randint(0, 3))]
    header = struct.pack("<4sIH", b"SD01", number, len(pages))
    raw = header + b"".join(pages)
    mode = r.choice(["ok", "ok", "ok", "tag", "count", "cut", "extra"])
    if mode == "tag":
        raw = r.choice([b"SD02", b"sd01", b"DS01"]) + raw[4:]
    elif mode == "count":
        claim = r.choice([len(pages) + 1, 256, 65535])
        raw = raw[:8] + struct.pack("<H", claim) + raw[10:]
    elif mode == "cut":
        raw = raw[:r.choice([r.randrange(len(raw)), len(raw) - 1])]
    elif mode == "extra":
        raw += _raw(r, r.randint(1, 9))
    valid = [number, [p.hex() for p in pages]]
    return [raw.hex()], valid if mode == "ok" else None


def _reclaim(r):
    pages = _pages(r)
    if r.randrange(2):
        pages.extend([[None] * r.randrange(4), []])
    result = []
    keep = 0
    for page in pages:
        live = [i for i, record in enumerate(page) if record is not None]
        result.append(page[:live[-1] + 1] if live else [])
        if live:
            keep = len(result)
    return [pages], result[:keep]


def _trade(r, rows):
    # Reuse old keys to create real updates and deletions across batches.
    pool = sorted({row[0] for row in rows} | set(_keys(r, 3)))
    chosen = r.sample(pool, r.randint(1, min(len(pool), 3)))
    return [_edit(r, key) for key in sorted(chosen)]


def _recover(r):
    base = _sequence(r, minimum=0)
    old_count = r.randint(0, min(2, base))
    prior = base - old_count
    rows = _table(r, r.randint(0, 4)) if prior else []
    prefix = ""
    old_ends = [0]
    for number in range(prior + 1, base + 1):
        edits = _trade(r, rows)
        prefix += _wire(number, edits)
        old_ends.append(len(prefix))
        rows = _overlay(rows, edits)
    r.shuffle(rows)
    checkpoint = rows[:]

    # Simulate the writer, recording the end byte of each complete new trade.
    # Compare the crash position with those offsets without parsing the log.
    journal = prefix
    states = [(end, base, sorted(checkpoint)) for end in old_ends]
    for step in range(1, 1 + min(r.randint(1, 4), _MAX_SEQ - base)):
        edits = _trade(r, rows)
        journal += _wire(base + step, edits)
        rows = _overlay(rows, edits)
        states.append((len(journal), base + step, rows))

    cut = r.choice([len(journal), len(prefix), max(0, len(journal) - 1),
                    r.randint(len(prefix), len(journal)), r.randint(0, len(journal))])
    retained, number, visible = max(state for state in states if state[0] <= cut)
    answer = [number, visible, cut - retained]
    return [base, checkpoint, journal[:cut]], answer


_GENERATORS = (
    _status, _little, _encode, _decode, _record_check, _summary,
    _capacity, _insert, _pack, _unpack, _page_check, _best_fit,
    _leaves, _fences, _leaf_number, _locate, _between, _postings,
    _last, _view, _changes, _write, _split, _read,
    _groups, _redo, _retire, _snapshot, _reclaim, _recover,
)


def _text(value):
    return json.dumps(value, separators=(",", ":"))



# Exclude the published worked examples from the additional practice.
_EXAMPLES = (
    '[[7,0,"Pepper"]]',
    '[4660]',
    '[[258,7,"pea"]]',
    '["2c010001036f6174"]',
    '["01000300036162"]',
    '[[[41,6,"pea"],[3,8,"bean"],[8,0,"pea"]]]',
    '[[10,0,15,7]]',
    '[["010000000161",null,"6300000003706561"],"11002a00046d696e74"]',
    '[["010000000161",null]]',
    '["01022e0237092e09000000000000000000000000000000000000000000000000000000000000000000000000000011002a00046d696e7400010002046265616e"]',
    '["01033202390600003208000000000000000000000000000000000000000000000000000000000000000000000000000000006300000003706561010000000161"]',
    '[[30,7,12,12,9],10]',
    '[[[31,0,0],[8,0,1],[26,1,0]],2]',
    '[[[[1,0,0],[4,0,1],[8,0,2]],[[10,0,3],[13,1,0],[22,1,1]],[[45,1,2]]]]',
    '[[8,22,45,70],22]',
    '[[[5,2,0],[13,0,9],[44,1,3]],13]',
    '[[[[1,0,0],[4,0,1],[8,0,2]],[[10,0,3],[13,1,0],[22,1,1]],[[45,1,2]]],8,22]',
    '[[[27,3,"mint"],[4,0,"rye"],[8,6,"mint"]]]',
    '[[["P",2,6,"rye"],["P",1,12,"pea"],["D",1],["P",2,2,"rye"]]]',
    '[[[1,12,"pea"],[2,6,"rye"]],[["D",2],["P",1,8,"pea"],["P",3,0,"flax"]]]',
    '[[[1,12,"pea"],[2,6,"rye"]],[[2,6,"rye"],[3,0,"flax"]]]',
    '[6,[["P",1,8,"pea"],["D",2]]]',
    '["B 9\\nD 12\\nC 9 1"]',
    '[["B 3","D 1","P 8 0 rye","C 3 2"]]',
    '[["B 5","D 3","C 5 1","B 6","P 4 3 pea"]]',
    '[7,[5,6,7,8,9]]',
    '[[["010000000161","00010002046265616e"],["11002a00046d696e74",null]],[[0,1],[1,0]]]',
    '["5344303100010000010001013a013a0600000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000010000000161"]',
    '[[["010000000161",null],[null],[null,"11002a00046d696e74",null],[null,null]]]',
    '[1,[[1,12,"pea"],[2,6,"rye"]],"B 2\\nP 1 8 pea\\nD 2\\nP 3 0 flax\\nC 2 3\\nB 3\\nD 1\\nP 4 8 oat\\nC 3 2"]',
)


def generate(lesson, seed):
    """Return a compact JSON case and its expected output without final newlines."""
    if type(lesson) is not int or not 1 <= lesson <= len(_GENERATORS):
        raise ValueError("Choose a database lesson from 1 to 30.")
    rng = random.Random(seed)
    make_case = _GENERATORS[lesson - 1]
    while True:
        values, answer = make_case(rng)
        text = _text(values)
        if text != _EXAMPLES[lesson - 1]:
            return text, _text(answer)
