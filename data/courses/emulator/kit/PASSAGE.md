# Night Passage

A game programming workshop for Lumen-8

The river is 16 lights across. Your boat starts just left of center, and every few frames a gate appears upstream. A gate has two adjacent openings. Slip through twelve gates to reach the harbor.

The entire game lives in an editable cartridge. Build it in four stages, make a level of your own, then try writing a pilot that certifies the level can be finished. You can start with the console in the browser or the included test machine. Once you have completed lesson 30, try the same recordings on your own CPU.

## First voyage

Choose **Night Passage** in the Console lab. Choose Right, press Frame once and switch to Still. The boat moves to column 8. Advance to frame 8. There should now be one safe crossing. Before frame 11, move right twice. The next opening begins at column 10.

Try a second experiment. Open **Game workshop**, leave the original settings in place and play the recording `.......R`. Each dot holds your position for one frame. The last character moves right. You arrive at the same first opening just in time. Why does this work? Movement is part of the current frame and precedes the collision test.

Use **Show lesson 30 input** to produce a three-line recording you can feed to an emulator in any language. Use **Play recording** to see the result on the actual console. A recording that runs out of buttons at a WAIT hands control back to you. A collision ends the run immediately.

## Set up a workbench

Extract the kit and make a copy of `passage_start.txt` called `mine.l8`. Keep the original `passage.l8` as a worked program to inspect later. Edit text files with a plain-text editor. Use Python 3.9 or newer in the kit folder. On Windows, use Command Prompt and substitute `py` for `python3`.

```sh
python3 assemble.py mine.l8
python3 test_passage.py --game mine.l8 --through 1
```

The first command checks that your source fits the machine. The second command should fail until the clock and controls work. It runs an independent interpreter and compares the game with a model that paints each row from its absolute frame number. It stops on the first different value. Add `--cpu` to run the same checks with your completed `machine.py`.

Your program can use any scratch bytes below 240, subject to this small testing contract.

| Address | Meaning |
| ---: | --- |
| 0 | Boat column, initially 7 |
| 1 | Number of frames attempted, including the current frame |
| 3 | Number of gates cleared, up to 12 |
| 5 | Outcome. 0 during play, 1 at the harbor, 2 after a collision |
| 240–255 | Eight display rows with two bytes per row |

All other locations begin at zero. The worked cartridge also uses 2 for a delay, 4 for the number of gates launched, 6 for a temporary byte and 16 through 27 for the level. Keep the cartridge at or below 128 words. Every frame, including initialization in the first one, has 128 instruction attempts. End an ordinary frame with WAIT and a final frame with STOP.

## 1 · Steer without a screen

Increment byte 1 once per frame. Read KEY. Masks 0 and 3 mean stay put. Mask 1 moves the boat left by one and mask 2 moves it right by one. Wrap around at either edge.

A smaller example is a pointer on an eight-slot dial. With the pointer at zero, subtracting one produces 255 in a byte. Its low three bits are all set. Keeping those three bits gives 7, the slot just to the left of zero. How many low bits should a river column keep?

Trace this sequence by hand before you assemble.

| Frame | Key | Expected column |
| ---: | --- | ---: |
| 1 | L | 6 |
| 2 | L | 5 |
| 3 | . | 5 |
| 4 | R | 6 |

Run the stage 1 check. A message showing the right column but a clock of zero usually means the change is still in a register. Confirm the write in memory page 00. A LIMIT usually means your loop reaches the beginning again before reaching WAIT.

## 2 · Separate the player from the water

For now, clear the entire screen and plot just the boat at row 7. Keep the boat column in RAM so that drawing is free to use A and X.

```sh
python3 test_passage.py --game mine.l8 --through 2
```

With one Right press the bottom row should be `........#.......`. Confirm that the two bottom bytes are `00 80` in hexadecimal. Press Left, then look for `01 00`. That one move crosses a byte boundary.

Try drawing without clearing. A held position flickers on and off. Lumen-8's PLOT toggles the selected pixel. A game must decide what to erase before drawing anything new.

## 3 · Scroll and launch gates

Replace the full clear with a downward copy. A short example shows why the direction matters. Imagine three rows called A, B and C. To move them down one row, copy B over C before copying A over B. If you write A over B first, the second copy can only read A.

The boat is in the last row. The first copy overwrites it. Never copy the bottom row back into the river. For the two screen bytes in row 7, the sources are 252 and 253. Repeat for rows 6 through 1. Clear row 0 after the copy. An unrolled copy takes 14 loads plus 14 stores. A loop trades cartridge space for instruction attempts. Measure both budgets.

Initialize the first opening of each gate in this order, starting at address 16.

```text
8 10 13 14 11 8 5 3 2 5 8 6
```

Launch on frames 1, 4, 7 and every third frame thereafter until you have launched all twelve. One design uses a cooldown. After a launch, skip two frames. Each skipped frame reduces the counter by one. A zero counter on entry means another launch is due. Use the **number already launched** as the index, then increment it.

A gate starts as two bytes of value 255. Toggle two adjacent pixels off. The second column wraps, so a gate beginning at 15 also opens column 0. In the starting layout the first top row is `########..######`. What byte values represent it?

For this milestone, draw the boat after scrolling and launching. Stop each ordinary frame at WAIT. Leave the scoring and end of the game to the next stage.

```sh
python3 test_passage.py --game mine.l8 --through 3
```

The test stops at frame 7, just before the first collision decision. Inspect rows 0, 3 and 6. They should contain gates beginning at columns 13, 10 and 8 respectively. The first gate's two bytes are 255 and 63.

## 4 · Use collision information once

How can your program distinguish a safe crossing from a quiet frame? Both produce a zero carry when you plot the boat. Before plotting, look at either half of the bottom row. Open water is empty. A gate has only two holes in the entire row, so each half has at least six set bits. Save that observation.

Next, plot the boat and test C immediately. A collision toggled a wall pixel off. Toggle it back before setting outcome 2 and stopping. Otherwise, if a gate was present, add one point. Stop with outcome 1 on the twelfth point. A successful crossing lights the boat in one of the two openings.

```sh
python3 test_passage.py --game mine.l8
python3 test_passage.py --game mine.l8 --cpu
```

An all-still recording should stop with zero points at frame 8. A run with 12 successful crossings ends on frame 41. Verify that last frame number by counting the 11 intervals after the first crossing.

If the boat crashes when it should be safe, step across PLOT. If the point count rises on empty water, inspect the saved byte and check whether you read it before drawing. If the console fits the ROM but reports LIMIT, count the instructions on the longest path, including the first frame's setup.

## Design a river and export it

```sh
python3 river.py --spacing 4 --gaps 15 0 1 3 6 8 9 12 14 0 3 6 > winding.l8
python3 console.py winding.l8
python3 river.py --replay .......R > first-gate.txt
python3 replay.py < first-gate.txt
```

The first pair uses a custom layout and your CPU. The second pair uses the default layout. Supply the same `--gaps` and `--spacing` options to every `river.py` command for a custom level. The generator changes literal loads in the original `passage.l8`. Keep that file unchanged. Use different names for your experiments.

Open the game's browser workshop and type the same columns. Use **Load river** and then inspect the source under **Write a cartridge**. Try making a layout that can only be finished by wrapping across the edge. Next design one that a pilot can finish without moving. How many different openings can you use in that second design?

## Challenge · Find the least movement

A recording uses `.` for no movement, `L` for left and `R` for right. Seek a safe recording with as few movement frames as possible. Count a held direction once per frame. Among equal costs prefer the earliest different character in the order dot, L, R.

Try implementing the planner before reading `river.py`. For each frame, track the columns the boat can reach. A reachable column offers three possible next positions. When a gate reaches row 7, discard every move ending outside its two openings. For the default spacing, which columns remain possible at frames 8, 11 and 14?

Now attach a cost and a tape to each column. If two prefixes reach the same column at the same frame, their future options are identical. A cheaper prefix wins. For equal costs, keeping the earlier tape preserves the requested tie rule, because every future character will be appended after that first difference.

The browser uses this forward approach. The kit works backward. From a particular column just before a frame, try each legal key and add its cost to the best future cost from the resulting column. Immediately after the last gate, every surviving column needs zero further moves. Check that the two methods agree.

```sh
python3 river.py --solve
python3 river.py --spacing 2 --solve
python3 test_passage.py
```

For the original river, the minimum is 24 movement frames among 41 total frames. With two frames between gates, no safe route survives beyond gate 6. To see why, work forward from gate 4. Its openings are 14 and 15. Gate 5 opens 11 and 12. In two moves the only reachable opening there is 12. Gate 6 opens 8 and 9, too far to reach in two more moves.

For a final experiment, change the rules to require one frame of stillness after switching direction. Two boats in the same column may now have different options. Decide what additional history a planner must remember. Show a pair of recordings that would have been interchangeable under the old rules.
