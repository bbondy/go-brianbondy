# Cartridge workshop

Build a delayed motion effect and a program that can solve a lamp puzzle for you. The first project works entirely in the Console lab. The second uses Python 3.9 or later with the standard library. You can finish the solver before your emulator works.

## 1 · Learn the assembler by moving one instruction

Choose Sweep in the Console lab. Find `again:`. The assembler keeps a table that associates each name with the byte address of the next instruction. The first instruction, `LDX 3`, takes two bytes at addresses 00 and 01. The label has value 02. Look at the final jump. You should see `2002`, opcode 20 followed by the address 02.

Put a `WAIT` immediately **before** the label. Assemble and load. The last word becomes 2004. Why does the screen stay blank for the first Frame? Why does each Frame after that still move the pixel?

Move the extra `WAIT` immediately **after** the label. Now the PC reaches that instruction on every lap. Use Step and watch it alternate between waiting after a draw and waiting before the next draw. This single change halves the speed.

Try `JMP 3` in the editor. The assembler refuses because the address lands in the operand of an instruction. Enter `2003 0000` in Program words and Load program. That path accepts raw bytes so you can test your CPU. Step twice. The first step sets PC to 03. The next fetch faults.

### Check your own labels

Run `python3 assemble.py sweep.l8` before and after the same edits in a copy of your file. Compare the resulting words with the lab. Invent one bad input for each of these errors.

* A label defined twice
* A jump past the last instruction
* A byte larger than 255
* A `PLOT` with an operand

Labels begin with a letter from A to Z, uppercase or lowercase, or an underscore. Later characters can also be digits. Put the colon directly after the name. Instructions ignore case. Names preserve it. Numbers are decimal unless they begin with `0x`.

## 2 · Make a second light follow you

Choose Echo. A single player input selects Left, Right or Still. Advance one Frame for each entry in the first row below. In the terminal player use `a` for left, `d` for right and an empty line for still.

```text
frame       1 2 3 4 5 6 7 8 9
input       R R L R . . . L R
upper       1 2 1 2 2 2 2 1 2
slot used   0 1 2 3 0 1 2 3 0
lower       0 0 0 0 1 2 1 2 2
```

For a delay of four frames, the lower light needs the column from four frames ago. Storing every frame would eventually fill memory. Keep just the four columns you still need. In each frame read the oldest slot, draw it, write the new column to that exact slot and then advance the slot index. Initially all slots contain zero.

1. Select memory page 10. Predict the contents of 10 through 13 immediately after frame four. They should read 01 02 01 02.
2. Click the address of `STA_X 10` in the disassembly. Press Frame. What are A and X just before this instruction? Why can the upper light and lower light both move on this frame even though there is only one X register?
3. Step through the store and Undo it. Verify the old byte returns. Clear the breakpoint and continue.
4. Double the delay. The slots starting at 16 decimal are free through at least 23. Change the wrap mask at the end of the program and check that a single Right followed by Still first reaches the lower light on frame nine.

### Design task · Three frames

Try `AND 2` and list the slots starting at zero. Can the index ever reach one? Explain why using a bit mask works for lengths two, four and eight.

Implement a three-slot ring. For example, after you add one, subtract three. If the result is zero, store zero. Otherwise add three back before storing. A byte that temporarily wrapped to 254 or 255 returns to the intended index after this addition. Check the slot sequence 0, 1, 2, 0, 1, 2. Verify the visible delay independently.

When your emulator is ready, run `python3 test_machine.py Tests.test_echo` on the original cartridge. Keep edited variants under other filenames.

## 3 · Play Lamp lock

Choose Lamp lock. Press Still and Frame to see the target. The upper row displays one byte. The middle row starts empty. The lower light indicates the pointer position, numbered 0 to 7 from left to right. Left and Right move around a ring. Each **landing** inverts that lamp. Staying still does nothing. A full bar along the bottom means you matched the target.

Rehearse the first two moves on paper.

```text
action   column   mask   lamps
start       0       —    00000000
right       1      40    01000000
left        0      80    11000000
```

All masks in that table are hex. Invert one bit with exclusive OR. Landing twice on a lamp undoes the first visit. Determine the result of Left, Right, Left from the start and check it in memory at F8.

The cartridge compares two bytes without a dedicated comparison instruction. If the target is `t`, flipping all eight bits gives `255 - t`. Adding one more gives `-t` modulo 256. After adding the middle row, zero means the two bytes are equal. Even for `t = 0` this holds. Test that case by changing the first instruction to `LDI 0`. Frame should stop immediately.

## 4 · Build a solver

Edit `lamps.py`. The function `move(state, direction)` takes a pair of integers and a one-letter string. It should return a new pair. Try these in a Python prompt in the kit directory.

```python
from lamps import move
assert move((0, 0), "L") == (7, 1)
assert move((7, 1), "R") == (0, 129)
assert move((3, 8), "R") == (4, 0)
```

Run `python3 check_lamps.py`. The first phase checks both directions at all 2,048 possible pairs, including pairs you might never see from the initial position.

Next write `solve(target)`. Return a shortest string consisting only of `L` and `R`. The column after the last move is unrestricted. The all-dark target accepts the empty string. Several strings may tie for first.

Use a queue. Begin with the initial state and no predecessor. Take the oldest pending state. If it matches, walk backward through its predecessors to recover the route. Otherwise, generate the two neighbors. For each new state, record where it came from and which button reached it, then append it to the queue. Record a state as seen when you enqueue it.

### Why this search works

Each edge costs one move. While removing states at distance d from the front, you append only states at distance d + 1. Consequently all shorter routes have already had a chance to reach a state before it is first recorded. Retaining one predecessor per pair is enough. Two states with different pointers can share the same lamps and offer different next moves, so keep both parts in your key.

Run `python3 check_lamps.py` again. An independent search using sets of lit columns compares your route lengths for all 256 targets. Then run `python3 check_lamps.py --cpu` to replay every route on your emulator with the real cartridge. The test expects the original `lamp.l8`. To try the reference planner, add `--answer`. You can also open `lamps_answer.py` after attempting both functions.

## 5 · Investigate what the player cannot reach

Record how many distinct pairs the queue visits if you explore to exhaustion. There are eight pointer positions and 256 possible patterns. You should find exactly 1,024 reachable pairs. All 256 targets appear. Four of them require thirteen moves.

Explain the missing half. Each move flips the parity of the pointer column, even across the wrap. It also flips the parity of the number of lit bits. The two parities start equal and stay equal. That rules out half the pairs. Exhaustive traversal confirms every remaining pair occurs.

### Finish with a challenge of your own

Change the target in a copy of the cartridge to `0xD6`. Find a shortest route. Give someone else only the source, the controls and a move limit. Keep a test recording of your own solution and verify the win bar appears on the final frame.

For a different puzzle, let Right cost two seconds and Left cost one. Does a shortest string still minimize time? A queue ordered by move count can now accept an expensive route too soon. Try a priority queue ordered by elapsed time, updating a predecessor when a cheaper arrival appears. Compare results for every target and find the first one where your original route costs more.
