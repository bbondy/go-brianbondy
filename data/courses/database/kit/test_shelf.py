"""Milestone tests. Run python3 test_shelf.py 1 through 5 as you progress."""
from copy import deepcopy
from pathlib import Path
import sys
import tempfile

import rules as r
from shelf import Index, Shelf, FormatError, command

BEAN = [258, 7, "bean"]
BODY = "02010700046265616e"


def records():
    assert r.row_status([7, 0, "rye"]) == "ok"
    assert r.row_status([0, -1, "bad label"]) == "key"
    assert r.little_word(258) == "0201"
    assert r.encode(BEAN) == BODY
    assert r.decode(BODY) == BEAN
    assert r.record_ok(BODY) and not r.record_ok(BODY[:-2])
    assert not r.record_ok(BODY[:-2] + "ff")
    assert r.summary([BEAN, [3, 0, "bean"]]) == [["bean", 2, 7]]


def pages():
    assert r.capacity([9, 0, 9]) == [1, 36]
    old = [BODY, None, BODY]
    slot, edited = r.insert_record(old, BODY)
    assert slot == 1 and edited == [BODY] * 3 and old[1] is None
    packed = r.pack_page(old)
    assert packed.startswith("01032e02370900002e09")
    assert r.page_ok(packed) and r.unpack_page(packed) == old
    assert not r.page_ok(packed[:8] + "38" + packed[10:])
    assert r.choose_page([13, 10, 10, 8], 9) == 1
    assert r.choose_page([8, 7], 9) == 2

    # Three 18-byte bodies leave exactly ten bytes for the header and slots.
    bodies = [r.encode([key, 4, "sunflowerseed"]) for key in (1, 2, 3)]
    slot, full = r.insert_record(bodies[:2], bodies[2])
    assert slot == 2 and full == bodies, "An exact fit should succeed"
    image = r.pack_page(full)
    assert r.page_ok(image) and r.unpack_page(image) == full
    for size in (5, 26):
        # Everything except the length obeys the page layout.
        start = 64 - size
        header = bytes([1, 1, start, 1, start, size])
        assert not r.page_ok(header.ljust(64, b"\x00").hex())


def indexes():
    rows = [[7, 0, "oat"], [2, 4, "rye"], [1, 5, "oat"], [8, 9, "mint"], BEAN]
    index = Index([[r.encode(row) for row in rows[:3]], [None] + [r.encode(row) for row in rows[3:]]])
    assert index.bounds == [8, 258]
    assert index.get(7) == rows[0] and index.address(7) == [0, 0]
    assert index.get(8) == rows[3] and index.get(6) is None
    assert index.named("oat") == [rows[2], rows[0]]
    assert index.scan(8, 258) == rows[3:]


def writing():
    ops = [["D", 258], ["P", 2, 3, "oat"], ["P", *BEAN]]
    folded = r.last_edits(ops)
    assert folded == [ops[1], ops[2]]
    after = r.view([BEAN], ops)
    assert after == [[2, 3, "oat"], BEAN]
    changes = r.delta([BEAN], after)
    assert changes == [ops[1]]
    text = r.write_batch(14, changes)
    assert text == "B 14\nP 2 3 oat\nC 14 1\n"
    lines, tail = r.split_tail(text)
    assert tail == "" and r.read_batch(lines) == [14, changes]
    assert r.read_batch(lines[:-1] + ["C 14 2"]) is None
    assert r.split_tail(text[:-1]) == [lines[:-1], "C 14 1"]


def recovery():
    source = [[None, BODY], [], [BODY, None, BODY]]
    original = deepcopy(source)
    retired = r.retire(source, [[2, 0], [2, 2]])
    assert source == original and r.reclaim(retired) == [source[0]]
    assert r.redo_indices(5, [4, 5, 6]) == [2]
    assert r.redo_indices(5, [4, 6]) is None
    assert r.open_snapshot("53443031010000000000") == [1, []]
    assert r.open_snapshot("53443031010000000100") is None

    # The only surviving frame predates the snapshot and has a different stock.
    stale_log = "B 1\nP 1 2 rye\nC 1 1\n"
    assert r.recover(2, [[1, 7, "rye"]], stale_log) == [2, [[1, 7, "rye"]], 0]

    # Every byte prefix of a two-row move. A second write after repair
    # verifies that a partial line cannot consume the next good transaction.
    before = [[4, 12, "pea"], [8, 0, "pea"]]
    after = [[4, 7, "pea"], [8, 5, "pea"]]
    wire = "B 2\nP 4 7 pea\nP 8 5 pea\nC 2 2\n"
    with tempfile.TemporaryDirectory() as tmp:
        for count in range(len(wire) + 1):
            store = Shelf(Path(tmp) / str(count))
            store.begin()
            for row in before:
                store.stage(["P", *row])
            store.commit()
            store.checkpoint()
            store.begin()
            for row in after:
                store.stage(["P", *row])
            assert store.index.scan() == before
            assert store.preview() == after
            assert store.prepare()[0] == wire
            complete = count == len(wire)
            assert store.tear(count) == (0 if complete else count)
            expected = after if complete else before
            assert store.sequence == (2 if complete else 1)
            assert store.index.scan() == expected, f"Trade failed at cut {count}"
            store.begin()
            store.stage(["P", *BEAN])
            store.commit()
            reopened = Shelf(store.folder)
            assert reopened.index.scan() == expected + [BEAN]
            assert reopened.index.named("pea") == expected

        # Simulate the checkpoint publication window with a stale log.
        stale = store.journal.read_bytes()
        store.checkpoint()
        store.journal.write_bytes(stale)
        store.reopen()
        assert store.sequence == 3 and store.index.scan() == after + [BEAN]
        assert store.journal.read_bytes() == b""
        command(store, "BEGIN")
        command(store, "DEL 8")
        command(store, "ROLLBACK")
        assert command(store, "GET 8") == after[1]
        command(store, "BEGIN")
        command(store, "DEL 8")
        command(store, "COMMIT")
        command(store, "CRASH")
        assert command(store, "GET 8") is None and command(store, "ALL") == [after[0], BEAN]

        # Deliberately broken, complete groups must stop the open.
        corrupt = b"B 5\nD 4\nC 5 2\n"
        store.journal.write_bytes(corrupt)
        try:
            store.reopen()
        except FormatError:
            assert store.journal.read_bytes() == corrupt
        else:
            raise AssertionError("Accepted a damaged commit")


if __name__ == "__main__":
    if not __debug__:
        sys.exit("Run without Python's -O option so that assertions are active.")
    part = sys.argv[1] if len(sys.argv) == 2 else "5"
    if part not in ("1", "2", "3", "4", "5"):
        sys.exit("Choose a milestone from 1 to 5.")
    for test in (records, pages, indexes, writing, recovery)[:int(part)]:
        try:
            test()
        except NotImplementedError as exc:
            sys.exit(str(exc))
        print("Passed", test.__name__)
