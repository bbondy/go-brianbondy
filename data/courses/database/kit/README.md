# Seed Shelf

Build a tiny catalogue for a seed library in thirty lessons. The kit supplies the shell, file I/O, transaction coordinator and integration tests. Complete the thirty numbered functions in `rules.py` to give the engine its behaviour. The course’s Seed Shelf tab is a working in-memory example.

Use Python 3.9 or newer. No package installation is needed. On Windows, substitute `py` for `python3` in the commands below.

## Optional project after lesson 18

[Find a packet without loading the shelf](INDEX_PROJECT.md) connects the database to Algorithms and Data Structures. Build a multi-level search tree in a second file, route a lookup by the first matching upper bound and walk linked leaves. Then compare every stored pointer with a physical page scan. The project includes its own sample generator and works before `rules.py` is complete.

Run `python3 index_lab.py --solution demo` for a temporary 185-packet experiment. Implement `disk_index.py` with the five local checks in `test_disk_index.py`. The full reference implementation is in `disk_index_solution.py`. Once you complete the main kit, try the optional index against your closed, checkpointed practice database.

## Install one rule

1. Unzip the complete folder and open a terminal there.
2. Write the lesson function directly in its slot in `rules.py`, replacing the `raise NotImplementedError(...)` line. Alternatively copy just the function from the lesson’s standalone program. Keep the name, parameters and final `RULES` tuple intact. Leave the terminal adapter below `if __name__` in the standalone file.
3. Save the lesson’s sample input in `case.txt`. Try `python3 run.py 1 < case.txt` in a Unix shell or `py run.py 1 < case.txt` in Windows Command Prompt. In PowerShell use `Get-Content case.txt | py run.py 1`. Replace the number with the rule you installed.
4. Download `database.py` from the course page and put it in this folder. Run `python3 database.py 1 python3 run.py 1`. The first number selects the tests. The second selects the installed rule. Change both when moving on. The passing code belongs in that lesson’s browser checker.

Each rule consumes ordinary Python values and returns a result. The adapter unpacks one JSON array of arguments and prints a compact JSON value. A standalone solution in another language can follow the same input and output format. Keep your project implementations in Python to connect them to this kit.

## Check a milestone

Run the command after you have installed the listed rules. Each milestone tests earlier ones as well. An unfinished rule names its lesson number.

| Installed | Command | Observable result |
| --- | --- | --- |
| 1–6 | `python3 test_shelf.py 1` | A packet becomes bytes and round-trips into a grouped report. |
| 1–12 | `python3 test_shelf.py 2` | A page survives packing, damage checks and hole reuse. |
| 1–18 | `python3 test_shelf.py 3` | A two-level primary index and a label index return matching rows. |
| 1–24 | `python3 test_shelf.py 4` | A draft becomes an exact journal frame with a validated commit. |
| 1–30 | `python3 test_shelf.py 5` | A real file survives every byte cut of a trade, a stale journal and a later delete. |

The final milestone deliberately creates a damaged frame in a temporary test folder and expects the engine to refuse it. It never edits your practice directory. Keep assertions enabled when running the tests.

## Run the database

After all five milestones pass, run `python3 shelf.py --demo`. A two-envelope trade is written one byte short and then in full. The total remains fourteen seeds. Only the complete trade changes how many are in each envelope.

Run `python3 shelf.py` for an interactive shell in a **temporary directory**. The database lasts through simulated crashes until you quit the shell. Try this session one line at a time.

```text
BEGIN
PUT 4 12 rye
PUT 9 2 rye
COMMIT
CHECKPOINT
PAGES
BEGIN
PUT 4 8 rye
PUT 9 6 rye
DRAFT
ALL
FRAME
TEAR 29
ALL
BEGIN
PUT 4 8 rye
PUT 9 6 rye
TEAR 30
ALL
NAME rye
RANGE 4 8
INDEX
SUMMARY
LOG
CRASH
GET 9
QUIT
```

The first batch becomes sequence 1. The second frame is exactly 30 ASCII bytes, including the final newline. `TEAR 29` appends the first 29 bytes and reopens the existing files. The old rows remain. Repeating the draft and using `TEAR 30` leaves a complete commit, so both changes survive. On a different dataset use `FRAME` to measure your own cut.

`DRAFT` reads private edits. `GET`, `NAME`, `RANGE`, `ALL` and `SUMMARY` always read committed rows. `DEL 4` stages the removal of key 4. `ROLLBACK` abandons all pending changes. `CRASH` discards memory and reloads the current files. `HELP` lists the commands.

## Keep a practice catalogue

For a session that survives closing the terminal, run `python3 shelf.py --persist`. This creates a dedicated `seed-shelf-practice` folder beside the program, or reopens it if it already belongs to the kit. Use one writer at a time. Close the first shell before opening another. Do not point a second copy at the same files. If an error stops the shell, inspect the original files before attempting changes.

The journal `shelf.log` uses ASCII with one LF byte after each line. `CHECKPOINT` publishes a new `shelf.bin` image before retiring the journal. The 10-byte header holds the four ASCII bytes SD01, the four-byte little-endian sequence and a two-byte little-endian page count. Every following page is 64 bytes.

A page’s first four bytes hold the version, slot count, start of packed data and live count. Slot i has a byte offset and a byte size at positions `4 + 2*i` and `5 + 2*i`. A pair of zeros marks a hole. The payloads grow back from the end. A live row uses a two-byte key, two-byte stock, one-byte length and 1–20 lowercase ASCII letters.

## Follow one transaction through the code

Open `shelf.py` and follow `Shelf.prepare`, `apply`, `Shelf.commit` and `restore`. The writer computes a complete private page set before appending the journal. On recovery the line parser validates the stream and rebuilds physical pages. Your final logical replay independently checks the result before the kit retires an unused suffix. `Index` bulk-loads four-entry leaves, upper bounds and label postings from the committed rows.

Use the kit only for disposable experiments. It models a single stopped process with an intact checkpoint, intact earlier journal bytes and an optional cut through the last append. It relies on same-directory atomic replacement. There is no multi-writer locking, backup system or guarantee against power loss, arbitrary byte changes or failing media. Keep important data elsewhere.
