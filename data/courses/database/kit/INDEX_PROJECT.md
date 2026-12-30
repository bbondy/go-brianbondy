# Find a packet without loading the shelf

A volunteer asks for packet 360. You can answer by decoding records until the key turns up. Tomorrow another volunteer wants 32 packets, in no particular order. Repeating the first search 32 times wastes a lot of work. What could you prepare once, put on disk and reuse for every question?

Build a read-only index for a Seed Shelf checkpoint. Your program will jump to the right part of a real file, handle a missing key without fetching an unrelated packet, and walk a range that crosses several index blocks. Then you’ll try to fool it with a plausible but incorrect address.

You can start after lesson 18 with the sample generator. For the exercise that uses a recovered catalogue, finish lesson 30 first. Python 3.9 or newer is enough. This project has its own local milestones. It does not change the 30 lesson checks.

## First experiment

Start in the unzipped kit folder. Use `py` in place of `python3` on Windows. Try the reference implementation immediately.

```sh
python3 index_lab.py --solution demo
```

This creates a temporary shelf, writes a separate binary index, verifies it, tries three searches and compares 32 lookups with a sequential scan. It leaves no practice files behind. Predict the number of data pages a failed search for 361 needs. The sample contains every even key from 2 through 370.

You should see these three results. The counts exclude opening and verifying the files.

| Request | Result | Index reads | Data reads |
| --- | --- | --- | --- |
| 360 | Five rye seeds | 3 | 1 |
| 361 | No packet | 3 | 0 |
| 358 through 364 | Four packets | 4 | 4 |

An index read retrieves a 64-byte block. A data read retrieves a 64-byte page. These are requests made by our Python code. The operating system can serve several from a single cached disk page. Keep the two counters separate so you can see which part of a design changed.

## Your workbench

Edit `disk_index.py`. Fill in one milestone at a time and run its test. The tests are cumulative. Change the number in `python3 test_disk_index.py 1` to choose the last check. The supplied `index_files.py` reads checkpoints directly, so these tests work even with a completely empty `rules.py`.

| Milestone | Your functions | Evidence to collect |
| --- | --- | --- |
| 1 | `pack` and `unpack` | A hand-encoded node and one rejected block |
| 2 | `build` | A sketch of the tree before and after adding key number 181 |
| 3 | `lower` and `seek` | The exact route taken on equality and in a gap |
| 4 | `get` and `scan` | The number of block reads for a range crossing a boundary |
| 5 | `audit` | An index that looks valid locally but names the wrong record |

The CLI uses your implementation by default. Add `--solution` before a subcommand to use `disk_index_solution.py` instead. You can run `python3 test_disk_index.py --solution 5` for a baseline. Keep assertions enabled. Every test uses an in-memory stream or a temporary directory.

To keep files around for inspection, use the following commands. Run `sample` once. It refuses to overwrite an existing `index-sample` directory. It also accepts `--rows N` from 0 to 32767. The examples here use the default of 185.

```sh
python3 index_lab.py sample
python3 index_lab.py --solution build
python3 index_lab.py --solution inspect 19
python3 index_lab.py --solution inspect 17
python3 index_lab.py --solution inspect 15
```

## A directory with more than one floor

In lessons 13–18, a list of upper bounds tells you which small sorted leaf to search. Imagine that list itself grows too big to fit in one disk block. Partition it in the same way. A parent stores the largest key reachable through each child and the child’s block number. Repeat until there is just one root.

This is a static, bulk-loaded tree in the style of a B+ tree. All references to actual records live at the same depth. Leaves have forward links. We deliberately allow a short final block at each level, even a parent with one child. A fully dynamic B+ tree would need policies for splitting, merging and minimum occupancy. Here the checkpoint is immutable, so we can rebuild the index when it changes.

The algorithm draws on four techniques from Algorithms and Data Structures. Lesson 4 finds the first departure at or after a given time. Here you need the first boundary at least as large as the key. Lesson 11 keeps a record’s fields together during a sort. Lesson 9 explains links between neighbours, and lesson 16 shows how a summary at a child can guide descent through a tree. The summary here is a maximum key.

## Milestone 1 · Encode one block

### There are two address spaces

`shelf.bin` is a normal Seed Shelf image. It begins with a 10-byte header. Page 0 starts at file offset 10. The body of a packet can move within a page, so its stable address for this image is a page and a slot. The supplied `Checkpoint.read(page)` returns a dictionary mapping live slot numbers to `(key, stock, label)` tuples. Holes are absent. `Checkpoint.entries()` walks every page, checks key uniqueness and produces `(key, page, slot)` triples in physical order.

`shelf.sxi` is the new file. It begins with a 64-byte header at block 0. Index block 1 starts at offset 64. For a node numbered `n`, `Blocks.read(n)` returns exactly 64 bytes from offset `64 * n`. The file wrappers reject invalid lengths and out-of-range reads. A reference to index block 0 stands for no node. Data page 0 and slot 0 are both ordinary valid addresses.

All multi-byte integers use little-endian order. The header occupies one block. `write_blocks` and `Blocks` already handle it for you.

| Header byte | Size | Meaning |
| --- | --- | --- |
| 0 | 4 | ASCII SX01 |
| 4 | 4 | Source checkpoint sequence |
| 8 | 2 | Source page count |
| 10 | 2 | Number of indexed keys |
| 12 | 2 | Root block, zero for an empty index |
| 14 | 2 | Number of nodes, excluding the header |
| 16 | 48 | Zero padding |

Every other block has a smaller four-byte header.

| Node byte | Size | Meaning |
| --- | --- | --- |
| 0 | 1 | ASCII L for a leaf or I for an internal node |
| 1 | 1 | Number of occupied entries |
| 2 | 2 | ID of the next leaf, zero for the last leaf and every internal node |
| 4 | 60 | Entries followed by zero padding |

A leaf entry has a two-byte key, two-byte page number and one-byte slot. An internal entry has a two-byte upper bound and two-byte child block ID. How many entries fit? Sixty payload bytes hold 12 leaf entries or 15 child pointers. The constants `CAPACITY[b"L"]` and `CAPACITY[b"I"]` record these results.

### Try a record of your own

Python’s `struct.Struct` describes a fixed binary layout. In `"<HB"`, the less-than sign selects little-endian standard sizes with no implicit padding. H is an unsigned two-byte integer. B is one unsigned byte. The format c stores exactly one byte such as `b"L"`.

```python
from struct import Struct

badge = Struct("<HB")
buffer = bytearray(8)
badge.pack_into(buffer, 2, 513, 7)
print(buffer.hex())
print(badge.unpack_from(buffer, 2))
```

The first two bytes stay empty. The number 513 is one plus two groups of 256. It appears as `01 02`, followed by `07`. The whole printout is `0000010207000000` and then `(513, 7)`. Try moving the starting offset to 5. The record should fit exactly.

### Your task

Use the supplied `Node(kind, next_leaf, entries)`, where entries is a list of integer tuples. `NODE` describes its header and `ENTRY[kind]` describes one entry. A node holds at least one entry. `pack` returns immutable bytes. `unpack` returns a Node. For invalid contents, call `check(condition, message)`, which raises `Invalid` on a false condition. Check byte counts before asking a Struct to unpack anything.

* Require the exact type byte, legal count and zero padding. Reject a nonzero link on an internal node.
* Require strictly increasing keys in 1–65535, with no duplicates.
* A leaf page must be in 0–65534. The largest file has 65535 pages, numbered from zero. Use the directory’s general slot range 0–29. The final audit checks whether that actual slot exists.
* A child ID must be in 1–65535. A leaf link may also be zero. At this stage the actual tree is unavailable.

A one-entry leaf with next block 6 and entry `(259, 4, 2)` begins `4c 01 06 00 03 01 04 00 02`. Exactly 55 zero bytes follow. Change its count to 13. Your reader should reject the block before decoding an entry beyond the buffer.

```sh
python3 test_disk_index.py 1
```

## Milestone 2 · Grow the tree from sorted runs

Write `build(entries)`. Return a list of packed blocks in increasing block ID order. The first item in the Python list is block 1. Leave the header to the supplied writer. A checkpoint with zero records produces an empty list.

1. Sort the triples by numeric key. Keep each page and slot attached. Reject duplicate keys, including duplicates that would land on opposite sides of a split.
2. Take consecutive groups of 12, filling every group except possibly the last one. Write all leaves first. The next leaf uses the following block number, unless this is the last leaf. Save one pair `(largest key, block ID)` per leaf.
3. If that pair list has exactly one item, you have the root. Otherwise take groups of 15 pairs. Append each new internal block and prepare its summary for the next level. Continue until one block remains.

The invariant after building a level is that the summaries partition all keys into disjoint increasing runs. A summary names exactly one block and its maximum key. Each parent preserves the invariant because its last child contains its largest key.

### Work this boundary out on paper

With 180 rows there are 15 full leaves and a single root. The 181st row requires leaf 16. Fifteen child pointers fit in the first parent, leaving a second parent with just one child. There must now be a third level. The default 185-row sample has the same shape.

```text
                     19
               /            \
          up to 360       up to 370
              17               18
        /   ...    \            |
       1    ...    15    →     16
   2 through 24   338..360   362..370
```

The horizontal arrow is a leaf link. Parent pointers go to smaller block numbers because their children were written earlier. Use this property when checking a descent. Block 19 starts at byte 1216. The complete index is 20 × 64 = 1280 bytes including the header.

```sh
python3 test_disk_index.py 2
```

## Milestone 3 · Find a leaf without reading its neighbours

Implement `lower(entries, key)` using binary search on the first field. Return the first qualifying position, or the length if there is no match. Maintain the half-open interval `[left, right)`. All entries before left are too small. All entries from right onward qualify. Equality can still be the answer. Which endpoint should move when a midpoint equals the key?

Write `seek(blocks, key)`. Start at `blocks.header.root`. Return `None` for the empty tree or when all upper bounds are too small. Otherwise read a single block per level and use the first qualifying entry. Descend through its child ID or, at a leaf, return `(block_number, node)`. Check that a child ID strictly decreases. A malformed cycle must never keep a host program busy.

For key 360 the first qualifying root pair is `(360, 17)`. Equality goes down the left branch. Block 17 then chooses 15. The final leaf entry is `(360, 1, 2)`. If your search goes to block 18, try tracing just the two entries at the root. For key 361 the correct route is 19, 18, 16. That leaf has a candidate of 362. Reaching a leaf does not establish an exact match.

```sh
python3 test_disk_index.py 3
```

## Milestone 4 · Resolve one row and walk a range

A hit at `(360, 1, 2)` names data page 1. It starts at byte `10 + 64 = 74`. Slot 2 lives at local directory offset `4 + 2 × 2 = 8`. Its two bytes at file positions 82 and 83 are 48 and 8 in decimal. The row begins 48 bytes into the page, at file offset 122. You should see `68 01 05 00 03 72 79 65`. Decode the last three letters to confirm the variety.

The supplied `checkpoint.resolve(entry)` follows that exact address and checks the fetched key. A second read of the same page still counts as another request in this version.

1. Write `scan(checkpoint, blocks, low, high)` as a generator yielding row tuples. A reversed interval is empty. Seek once to the first possible leaf and use `lower` for its starting position.
2. Iterate until the next key exceeds high or you have emitted high itself. At the end of a leaf, follow its link and start at position zero. Require increasing links and a leaf destination. A link of zero ends the chain.
3. Write `get(checkpoint, blocks, key)`. Return one row tuple or `None`. You can reuse an exact one-key interval. An absent key should never cause a data page read.
4. Search from 358 to 364. The first two records come from leaf 15 and the other two from leaf 16. Following the link avoids visiting the root and block 18 again.

A generator pauses at `yield` and resumes when another item is requested. Calling `list(scan(...))` consumes the whole interval. Calling `next(scan(...), None)` asks only for the first result and supplies a default if there isn’t one. A generator can exit early with a bare `return`.

```sh
python3 test_disk_index.py 4
```

## Milestone 5 · Prove that the file belongs to this shelf

The file header is a useful early warning. It cannot establish that every key still points to its row. Two catalogues can have the same commit sequence and size. A damaged upper bound can also preserve local sort order while sending a valid search down the wrong branch.

Implement `audit(checkpoint, blocks)` independently of `build`. Return height zero for an empty tree, one for a single leaf, and so on. Raise `Invalid` on any disagreement. Use the checked node decoder from milestone 1. A full audit is deliberately more expensive than a lookup.

* Check sequence and page count. Check the header’s key count against a fresh projection of all physical slots. Verify the root is the last node. A zero-key file must have no nodes.
* Start with the expected leaf triples in sorted order. Read actual blocks in increasing order. Require the prescribed occupancy, kind, key and physical address of every entry. Verify every forward link, including the final zero.
* Derive each next-level expectation from the maxima and block IDs you just observed. Compare stored parent pairs to that expectation. Repeat to the single root. No trailing nodes can remain. This verifies child identities and prevents a shared subtree from replacing a missing one.
* Leave `shelf.bin` and `shelf.log` alone. The supplied publisher writes a temporary index, audits it and only then replaces `shelf.sxi`. A failed audit leaves the last good index in place.

Try the smallest plausible lie. In root block 19, change the first bound from 360 to 359. Both entries are still positive, in order and well formed. The audit must reject the root. The verification milestone injects this and other defects in temporary copies, including a wrong page, an empty destination slot, a cycle, a shared child and an unexpected extra root.

```sh
python3 test_disk_index.py 5
python3 index_lab.py build
python3 index_lab.py audit
python3 index_lab.py get 360
python3 index_lab.py range 358 364
python3 index_lab.py bench
```

The last five commands use the sample folder created earlier. Try `python3 index_lab.py demo` to run without that folder.

## Connect your own database

After installing all 30 rules, run the comparison test first.

```sh
python3 test_disk_index.py 5 --engine
```

Eight cycles create, update and delete packets in a temporary database. Each cycle checks 192 point lookups against a separate dictionary and three ranges against the in-memory index. Watch for a failure that occurs only after an update. Did your builder keep a page and slot from the previous image? A packet can move even when its key survives.

For your own data, close any other shell using your practice shelf. Make a checkpoint in `python3 shelf.py --persist`. Enter `CHECKPOINT` followed by `QUIT`. Then run the following commands using a key from your catalogue.

```sh
python3 index_lab.py --practice build
python3 index_lab.py --practice get 9
python3 index_lab.py --practice range 1 20
```

The practice mode writes only its own derived index and temporary file beside the existing data. The index is disposable. No database operation relies on it. Never run the indexer and a writer at the same time.

Now commit a real change, quit without taking a checkpoint and try the lookup again. The tool refuses any nonempty journal, even an unfinished suffix. Recovery belongs to the existing shelf shell. Reopen it, check the recovered rows, run `CHECKPOINT` and quit. An old index should now fail the sequence check. Rebuild it and confirm the change. A completed transaction and a published index are two separate events.

## Decide when the preparation pays off

For N rows the simple builder reads every page and sorts the address triples, using O(N log N) comparisons and O(N) working storage. Empty pages add page reads even when they contribute no rows. The verifier repeats the scan and sort and visits all index blocks. Both phases are offline work.

For H levels a successful lookup needs H index reads and one data read after verification. A large range pays for additional leaves and, in the unoptimized version, one page read per returned row. The operating system may cache the underlying bytes. The logical counts remain useful for comparing algorithms.

The CLI audits on each open, then resets the counters. Repeating `get` from the shell pays that full cost each time. `bench` holds both files open and compares many lookups after one audit. On the default sample, compare 32 × 4 indexed reads with the sequential total printed on your machine. The scan stops at the first match. A single lookup on the first page may favour the scan.

Choose one follow-up experiment and record the result.

1. **Page reuse.** Cache only the most recently decoded page during one range. The interval 358 through 364 touches pages 1, 1, 1 and 0. Can you reduce the four data reads to two while still checking every key? Try a shuffled shelf as a counterexample.
2. **Keep the root resident.** Retain only the verified root during a batch of 32 successful searches. Predict how many index reads disappear. Decide whether initial loading belongs in the number you report.
3. **Prove a threshold.** Calculate the smallest row count that needs four levels. Generate a fresh sample of that size in another copy of the kit. Inspect the final three parents and explain why an almost empty right edge can still be correct.

Keep your tree sketch, your first failing counterexample and your before-and-after read counts with your implementation. These show what the index guarantees and when that guarantee costs more than it saves.
