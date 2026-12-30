"""Seed Shelf. A single-process teaching database for disposable practice data.

The only files it manages are in its own new practice folder. A file or
recovery error stops the session. Never run two writers on the same folder.
"""
import argparse
import json
import os
from pathlib import Path
import sys
import tempfile

import rules as r


class FormatError(Exception):
    """A stored invariant failed. Stop instead of writing a dubious state."""


def require(condition, message):
    if not condition:
        raise FormatError(message)


# Rows have permanent keys. Page and slot numbers are tied to a specific image.
class Index:
    def __init__(self, pages):
        self.pages = pages
        entries = []
        rows = []
        for page, slots in enumerate(pages):
            for slot, body in enumerate(slots):
                if body is None:
                    continue
                require(r.record_ok(body), f"Bad record in page {page}, slot {slot}")
                row = r.decode(body)
                rows.append(row)
                entries.append([row[0], page, slot])
        require(len({row[0] for row in rows}) == len(rows), "Duplicate keys")
        self.leaves = r.make_leaves(entries, 4)
        self.bounds = r.fences(self.leaves)
        self.labels = dict(r.postings(rows))

    def address(self, key):
        leaf = r.leaf_number(self.bounds, key)
        return [] if leaf < 0 else r.locate(self.leaves[leaf], key)

    def row_at(self, key, page, slot):
        row = r.decode(self.pages[page][slot])
        require(row[0] == key, "Stale index entry")
        return row

    def get(self, key):
        address = self.address(key)
        return self.row_at(key, *address) if address else None

    def named(self, label):
        return [self.get(key) for key in self.labels.get(label, [])]

    def scan(self, low=1, high=65535):
        return [self.row_at(*entry) for entry in r.between(self.leaves, low, high)]


def place(pages, row):
    """Insert into a private page set. The caller owns these lists."""
    body = r.encode(row)
    space = []
    for page in pages:
        lengths = [len(v) // 2 if v is not None else 0 for v in page]
        _, available = r.capacity(lengths)
        space.append(available)
    target = r.choose_page(space, len(body) // 2)
    if target == len(pages):
        pages.append([])
    slot, result = r.insert_record(pages[target], body)
    require(slot >= 0, "The allocator chose a page that could not fit the row")
    pages[target] = result


def apply(index, changes):
    addresses = [index.address(op[1]) for op in changes]
    private = r.retire(index.pages, [a for a in addresses if a])
    for op in changes:
        if op[0] == "P":
            place(private, op[1:])
    return Index(r.reclaim(private))


def encode_image(sequence, pages):
    header = b"SD01" + sequence.to_bytes(4, "little") + bytes.fromhex(r.little_word(len(pages)))
    output = bytearray(header)
    for slots in pages:
        page = r.pack_page(slots)
        require(r.page_ok(page) and r.unpack_page(page) == slots, "Page failed its round trip")
        output.extend(bytes.fromhex(page))
    return bytes(output)


def decode_image(blob):
    image = r.open_snapshot(blob.hex())
    require(image is not None, "Invalid image header or image length")
    sequence, pages = image
    require(all(r.page_ok(page) for page in pages), "Invalid page structure")
    return sequence, Index([r.unpack_page(page) for page in pages])


def sync(stream):
    stream.flush()
    os.fsync(stream.fileno())


def replace_file(path, raw):
    # The temporary file belongs to this operation, in the same directory.
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as file:
        file.write(raw)
        sync(file)
    os.replace(file.name, path)


def restore(snapshot, journal):
    base, index = decode_image(snapshot)
    original = index.scan()
    lines, fragment = r.split_tail(journal)
    frames, pending = r.committed_groups(lines)
    transactions = [r.read_batch(frame) for frame in frames]
    require(None not in transactions, "Damaged complete journal batch")
    positions = r.redo_indices(base, [seq for seq, _ in transactions])
    require(positions is not None, "Nonconsecutive journal history")

    # Only an unfinished final append is expected in this failure model.
    # Closed frames were all validated above, including old ones.
    if pending:
        require(pending[0].startswith("B ") and
                all(line.startswith(("P ", "D ")) for line in pending[1:]),
                "Unexpected text in unfinished batch")
    if fragment:
        require(fragment[0] in ("PDC" if pending else "B"), "Unexpected final fragment")
    dropped = sum(len(line) + 1 for line in pending) + len(fragment)
    sequence = base
    for i in positions:
        sequence, changes = transactions[i]
        index = apply(index, changes)

    # The capstone is an independent logical reference for the page engine.
    observed = [sequence, index.scan(), dropped]
    require(observed == r.recover(base, original, journal), "Replay and page results disagree")
    retained = "".join(r.write_batch(*transactions[i]) for i in positions)
    return sequence, index, dropped, retained


class Shelf:
    """One connection, one writer. Draft edits exist only in memory."""
    marker = b"Seed Shelf teaching files v1\n"

    def __init__(self, folder):
        self.folder = Path(folder)
        self.snapshot = self.folder / "shelf.bin"
        self.journal = self.folder / "shelf.log"
        marker = self.folder / "FORMAT"
        if not self.folder.exists():
            blank = encode_image(0, [])
            self.folder.mkdir()
            replace_file(self.snapshot, blank)
            replace_file(self.journal, b"")
            replace_file(marker, self.marker)
        require(not self.folder.is_symlink() and
                all(p.is_file() and not p.is_symlink() for p in (marker, self.snapshot, self.journal))
                and marker.read_bytes() == self.marker,
                "Expected a private Seed Shelf practice directory")
        self.reopen()

    def reopen(self):
        self.draft = None
        snapshot = self.snapshot.read_bytes()
        log = self.journal.read_bytes().decode("ascii")
        sequence, index, dropped, retained = restore(snapshot, log)
        # Retire older, checkpointed history. Never append to a torn suffix.
        if retained != log:
            replace_file(self.journal, retained.encode("ascii"))
        self.sequence, self.index = sequence, index
        return dropped

    def begin(self):
        if self.draft is not None:
            raise ValueError("Commit or roll back the open batch first.")
        self.draft = []

    def stage(self, operation):
        if self.draft is None:
            raise ValueError("Start with BEGIN.")
        if operation[0] == "P":
            result = r.row_status(operation[1:])
            if result != "ok":
                raise ValueError("Invalid " + result)
        elif operation[0] != "D" or not 1 <= operation[1] <= 65535:
            raise ValueError("Use a valid put or delete.")
        self.draft.append(operation)

    def preview(self):
        if self.draft is None:
            raise ValueError("Start with BEGIN.")
        return r.view(self.index.scan(), r.last_edits(self.draft))

    def prepare(self):
        rows = self.preview()
        edits = r.delta(self.index.scan(), rows)
        if not edits:
            return "", self.index
        if self.sequence == 4294967295:
            raise ValueError("Sequence limit reached.")
        proposed = apply(self.index, edits)
        require(proposed.scan() == rows, "Private pages disagree with the draft")
        frame = r.write_batch(self.sequence + 1, edits)
        require(r.read_batch(frame.splitlines()) == [self.sequence + 1, edits]
                and frame.endswith("\n"), "Journal failed its round trip")
        return frame, proposed

    def append(self, frame):
        with self.journal.open("ab") as stream:
            stream.write(frame.encode("ascii"))
            sync(stream)

    def commit(self):
        frame, proposed = self.prepare()
        if frame:
            self.append(frame)  # Log first. Publish the private view afterwards.
            self.sequence += 1
            self.index = proposed
        self.draft = None
        return self.sequence

    def tear(self, count):
        """Simulate a process stopping after exactly count new journal bytes."""
        frame, _ = self.prepare()
        if not frame or not 0 <= count <= len(frame):
            raise ValueError("Use FRAME and choose a byte count from 0 through its length.")
        self.append(frame[:count])
        return self.reopen()

    def checkpoint(self):
        if self.draft is not None:
            raise ValueError("Finish the batch before checkpointing.")
        raw = encode_image(self.sequence, self.index.pages)
        sequence, check = decode_image(raw)
        require(sequence == self.sequence and check.scan() == self.index.scan(),
                "Snapshot failed its round trip")
        replace_file(self.snapshot, raw)
        # A stop here leaves the old history and a newer complete checkpoint.
        replace_file(self.journal, b"")


HELP = """Transactions
  BEGIN                     open a private draft
  PUT key stock label       add or replace a packet
  DEL key                   remove a packet
  DRAFT                     preview the private rows
  FRAME                     show the planned journal bytes and length
  COMMIT | ROLLBACK         publish or discard the whole draft

Committed reads
  GET key | NAME label | RANGE low high | ALL | SUMMARY
  PAGES | INDEX | LOG

Crash experiments
  TEAR n                    append just n bytes of FRAME and reopen
  CRASH                     forget memory and reopen existing files
  CHECKPOINT                install a new image and retire old history
  HELP | QUIT
"""


def command(store, line):
    words = line.split()
    if not words:
        return
    cmd = words[0].upper()
    args = words[1:]
    if cmd == "PUT" and len(args) == 3:
        store.stage(["P", int(args[0]), int(args[1]), args[2]])
        return store.preview()
    if cmd == "DEL" and len(args) == 1:
        store.stage(["D", int(args[0])])
        return store.preview()
    if cmd == "GET" and len(args) == 1:
        return store.index.get(int(args[0]))
    if cmd == "NAME" and len(args) == 1:
        return store.index.named(args[0])
    if cmd == "RANGE" and len(args) == 2:
        return store.index.scan(int(args[0]), int(args[1]))
    if cmd == "TEAR" and len(args) == 1:
        dropped = store.tear(int(args[0]))
        return {"discarded_bytes": dropped, "sequence": store.sequence}
    if args:
        raise ValueError("Check the argument count. Use HELP for commands.")
    if cmd == "BEGIN":
        store.begin()
        return "Draft opened"
    if cmd == "DRAFT":
        return store.preview()
    if cmd == "ROLLBACK":
        store.draft = None
        return "Draft discarded"
    if cmd == "FRAME":
        text, _ = store.prepare()
        return {"bytes": len(text), "text": text}
    if cmd == "COMMIT":
        return {"sequence": store.commit()}
    if cmd == "ALL":
        return store.index.scan()
    if cmd == "SUMMARY":
        return r.summary(store.index.scan())
    if cmd == "PAGES":
        return [r.pack_page(page) for page in store.index.pages]
    if cmd == "INDEX":
        return {"bounds": store.index.bounds, "leaves": store.index.leaves, "labels": store.index.labels}
    if cmd == "LOG":
        return store.journal.read_bytes().decode("ascii")
    if cmd == "CRASH":
        dropped = store.reopen()
        return {"discarded_bytes": dropped, "sequence": store.sequence}
    if cmd == "CHECKPOINT":
        store.checkpoint()
        return {"image_bytes": store.snapshot.stat().st_size, "sequence": store.sequence}
    raise ValueError("Unknown command. Use HELP for instructions.")


def demo(store):
    # One trade, two crash points. The complete prefix must survive.
    for request in ["BEGIN", "PUT 4 12 rye", "PUT 9 2 rye", "COMMIT", "CHECKPOINT",
                    "PAGES", "BEGIN", "PUT 4 8 rye", "PUT 9 6 rye", "FRAME"]:
        print(request, command(store, request))
    frame, _ = store.prepare()
    print("Missing last byte. Discarded", store.tear(len(frame) - 1))
    print("After short write", store.index.scan())
    for request in ["BEGIN", "PUT 4 8 rye", "PUT 9 6 rye"]:
        command(store, request)
    print("Whole batch. Discarded", store.tear(len(frame)))
    print("After full write", store.index.scan())
    print("Journal", repr(command(store, "LOG")))
    print("Index", command(store, "INDEX"))
    print("Reopen", command(store, "CRASH"), command(store, "SUMMARY"))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--demo", action="store_true", help="replay a short crash experiment")
    mode.add_argument("--persist", action="store_true", help="keep the dedicated practice directory")
    options = parser.parse_args()
    with tempfile.TemporaryDirectory() as tmp:
        folder = Path(__file__).resolve().parent / "seed-shelf-practice" if options.persist else Path(tmp) / "lab"
        store = Shelf(folder)
        if options.demo:
            demo(store)
            return
        print("One writer only. Practice files in", folder if options.persist else "a temporary folder")
        print(HELP)
        while True:
            try:
                line = input(f"shelf[{store.sequence}]> ").strip()
            except EOFError:
                break
            if line.upper() == "QUIT":
                break
            if line.upper() == "HELP":
                print(HELP)
            elif line:
                try:
                    print(json.dumps(command(store, line)))
                except ValueError as error:
                    if isinstance(error, (UnicodeError, json.JSONDecodeError)):
                        raise
                    print(error)


if __name__ == "__main__":
    try:
        main()
    except (NotImplementedError, FormatError, OSError, UnicodeError) as error:
        sys.exit(str(error))
