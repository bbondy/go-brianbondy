# Night shift at the LED sign shop

A ferry landing has an eight-by-eight sign. The operator wants a little sailboat to pass beneath the moon. A full picture takes eight bytes, and the sign receives only 70 bytes for the whole crossing. Can you make a five-second film fit?

You will design moving pictures, decode changes in RISC-V assembly and watch your own output play in a terminal. Finish the memory, loop and procedure lessons first. Your lesson 30 drawing controller is useful for the last project. You can do all five milestones without it.

Allow two short sessions. In the first, draw a frame and decode its changed rows. In the second, make the picture move, test it and compare storage costs. All commands below run from the directory containing `runner.py`. Use Python 3.8 or newer. On Windows, `py` can replace `python3`.

## 1. Watch the delivery

```sh
python3 flipbook.py show films/harbor.txt
python3 flipbook.py show films/harbor.txt --live
```

The first command prints still pictures and their tick numbers. The second plays them once at four ticks per second in a terminal supporting ANSI cursor movement. The live view doubles the width of each pixel to make it look closer to square. Use the still view if you prefer to avoid motion or if your terminal shows escape sequences. Redirected output always uses stills.

Look at the boat's sail, then look at the moon. Most pictures change the sail. None changes the moon after it first appears. You can exploit that difference.

| Storyboard | What to watch |
| --- | --- |
| `films/spark.txt` | One light steps sideways while a second appears. Use this one for hand tracing. |
| `films/harbor.txt` | The moon stays fixed as the boat leaves the right edge. |
| `films/sprout.txt` | A raindrop falls quickly. The plant takes longer to bloom. |
| `films/launch.txt` | The pad stays lit even when the rocket leaves the sign. |

At this point Python is showing the original art. Later you will add `--asm animation.s`. That runs your assembly through the course runner, checks every output row against the original art and displays the rows your program actually printed.

## 2. Make a two-picture sketch

Open `films/spark.txt` in a text editor. A **frame** is one complete picture in the storyboard. A **tick** is one opportunity to display a picture. The header `frame 2` means “keep the following picture up for two ticks.” Write eight rows per frame. Each row contains eight pixels. Use `#` for light and `.` for dark. A semicolon begins a comment in an art file. Empty lines are optional.

Here is a different picture you can copy to a new file named `kite.txt`.

```text
frame 2
...#....
..###...
.#####..
..###...
...#....
....#...
...#....
........
```

Append a second frame by copying those nine lines. Change its hold to 3 and move the end of the tail one pixel to the right. Leave the upper six rows untouched.

```sh
python3 flipbook.py show kite.txt
python3 flipbook.py pack kite.txt
```

**Exercise A.** How many clock ticks does the film occupy? What is the numerical value of the seventh row in the first frame? What is it in the second? Write your predictions before looking at the packed data.

The player accepts 1 through 32 frames and a hold of 1 through 8 ticks on each. Those limits keep even the largest exercise within the runner's budget when decoded with the reference algorithm.

## 3. Read the wire format

```sh
python3 flipbook.py pack films/spark.txt
```

Each number below fits in one unsigned byte. The first number counts **packets**. One packet describes the transition to one storyboard frame and how long to show it. The decimal text makes the bytes easy to type into the debugger. Line breaks between packets are for people. The assembly services read one number at a time.

```text
2
1 128 128
2 129 192 1
```

| Field | Size | Rule |
| --- | --- | --- |
| Packet count | 1 byte at the start | 1 to 32, including packets for repeated pictures |
| Hold | 1 byte per packet | 1 to 8 ticks |
| Row mask | 1 byte per packet | Bit 7 selects row 0, bit 6 selects row 1, down to bit 0 for row 7 |
| Changes | One byte per set mask bit | Nonzero XOR differences, in order from the top row to the bottom |

Begin with eight zero bytes at addresses 256 through 263. The runner gives you that state for free. An unset mask bit leaves the corresponding row alone and consumes **no** input. A zero mask is legal. In that case the packet contains exactly two bytes. After applying all changes, print eight unsigned row values per tick, one decimal number per line. No separators, frame numbers or labels go to standard output. A complete film occupies 8 to 2,048 output lines.

There are two different eight-bit views. In the **mask**, a bit chooses a row from top to bottom. In a **row byte**, a bit chooses a pixel from left to right. A set bit on the left is worth 128 in both views.

### Why XOR carries a change

Look at two versions of a single row. XOR sets each bit where the two inputs differ. The third row below tells the sign which lights to flip.

```text
00110100    old row     52
00011100    new row     28
00101000    change      40
```

To decode, combine the old row with the change using XOR again. The lights at x = 2 and x = 4 flip, leaving the new row. Try an OR instead. A lit pixel that should go dark will stay on.

Trace the spark film by hand. Its first packet changes just row 0. It turns on the leftmost light. The second mask is 129, or `10000001`, so the decoder reads two changes. Row 0 becomes `128 XOR 192 = 64`. Row 7 becomes `0 XOR 1 = 1`. The final picture appears twice.

| Tick | Row 0 | Rows 1 through 6 | Row 7 |
| --- | --- | --- | --- |
| 1 | 128 | all 0 | 0 |
| 2 | 64 | all 0 | 1 |
| 3 | 64 | all 0 | 1 |

**Exercise B.** A packet contains `3 36 12 128`. Which row addresses must the decoder visit to write data? If both old row values were 255, what will be printed for those rows? How many decimal lines does this one packet produce?

## 4. Build your decoder

Edit `animation.s`. The starter reads the packet count and one header. Two leaf routines return immediately. That makes it safe to assemble and lets you tackle a single job at a time. The first check should report a missing row until you implement it.

| Register or address | Purpose |
| --- | --- |
| `s0` | First LED address, 256 |
| `s1` | Number of packets still to process, including the current packet |
| `s2` | Number of ticks for this packet |
| `s3` | Current row mask |
| `t0` through `t6` | Temporary values owned by the current routine |
| `a7` | Service 5 reads, 1 prints, 10 exits |
| `a0` | The number just read or about to be printed |

Each routine may use temporaries freely. Leave the saved registers unchanged inside the two leaf routines. The course's `ecall` services leave `ra` intact. If you add a nested `jal ra, ...`, make a plan for saving the older return address first.

The inputs supplied to your decoder are guaranteed valid. The player validates storyboard syntax and packed files. Concentrate on consuming the right number of bytes and producing exactly the required rows.

### Milestone 1 · Show the unlit sign

Implement `send_rows`. Start at the current display base and read one byte per row. The print service expects a value in `a0`. A pointer to a row and the contents of that row are different things. Advance the pointer by one after using it. Return to the caller after exactly eight prints.

```sh
python3 flipbook.py check animation.s 1
```

This test uses `1 1 0`. A single packet holds the blank sign for one tick. In a scratch copy, try writing 200 to address 260 immediately before calling your routine. The fifth number should now be 200. If it is negative, revisit signed and unsigned byte loads. Remove the temporary write before continuing.

### Milestone 2 · Address one selected row

Inside `patch_rows`, handle a mask with at most one set bit. Try sweeping a one-bit selector down the eight positions. Start with `10000000` in binary. Use a logical shift to advance it. Move a row address alongside it. At the start of iteration y, the selector and address must refer to the same row.

When the mask and selector overlap, read one payload byte using service 5 and apply the change to the row already in memory. For now all old rows are blank. Do not read a payload byte if the selector never matches.

```sh
python3 flipbook.py check animation.s 2
```

Use `1 1 16 1` in the debugger. Only row 3 should change and its rightmost light should come on. If row 4 changes instead, compare your selector direction with the mask table. If a very large row value appears, check whether you loaded more than one byte.

### Milestone 3 · Handle scattered changes

Make the sweep visit all eight positions even after finding a changed row. On a hit, the input cursor advances. On a miss, only your row address and selector advance. A payload byte is always the next one in the stream, regardless of how many dark rows you have passed.

```sh
python3 flipbook.py check animation.s 3
```

Try `1 1 129 255 1`. The first row should be completely lit, the last should contain a single dot of light on the right and the six middle rows should stay dark. A read past the end usually means a missing branch around the read service. An unread number often means an early return.

**Exercise C.** Imagine two ways to end the sweep. One tests whether the shifting selector has reached zero. Another stops when a separate row counter reaches eight. Which one needs fewer registers in your implementation? What would happen if your selector started at 1 and still shifted right?

### Milestone 4 · Make a light move

Make the main program process every packet. Finish the current packet before reducing the number still to process. Preserve the LED bytes between packets. Restore the read service before reading a new header. Your print routine may have changed `a7`.

```sh
python3 flipbook.py check animation.s 4
```

This stage uses one tick per packet. The input below moves a light one place to the right.

```text
2
1 128 128
1 128 192
```

If the second picture shows two lights, stop before the second store. Inspect the old byte, the delta and the value being written. The old byte is 128 and the delta is 192. What operation produces the required 64? A decoder that writes the delta directly can pass every single-frame check.

**Exercise D.** Append a packet that holds that last picture for one more tick without transmitting any row data. Then append another packet that turns the sign completely dark. Update the leading count. Predict all four top-row values.

### Milestone 5 · Separate time from changes

Give each packet an inner loop that publishes its picture for the required number of ticks. A packet updates memory once. Each tick prints the resulting display. No new payload bytes are needed while the picture is held.

```sh
python3 flipbook.py check animation.s
python3 flipbook.py show films/spark.txt --asm animation.s
python3 flipbook.py show films/harbor.txt --asm animation.s --live
```

The cumulative checker has 24 cases. They include a zero mask, erasing lights, a hold of eight, original films, repeatable mixed changes and a 32-packet stress case. A successful result requires every input consumed, a normal exit, and every expected row in order. It checks observable behaviour. Use the debugger to confirm that your own program actually maintains the display at 256 through 263.

If an error mentions tick 12, row 3, find the corresponding line in the printed stream. Ticks start at 1 and rows start at 0. The line is `8 × (12 − 1) + 3 + 1 = 92` when counting lines from 1.

## 5. Isolate a defect

The `show --asm` command verifies the result before displaying it. To see a faulty picture, keep the three stages separate. The following commands work in a shell that supports pipes and output redirection.

```sh
python3 flipbook.py pack films/spark.txt | python3 runner.py animation.s > rows.txt
python3 flipbook.py view rows.txt
```

`view` requires groups of eight decimal row lines between 0 and 255. It shows any structurally complete result, including a picture with the wrong pixels. Use a fresh output filename because shell redirection replaces an existing one.

For a short trace, run `python3 runner.py --trace animation.s` and enter the three lines of spark input from section 3. Each trace line goes to standard error. The first number is the executed instruction count. Look for writes to the LED bytes. Compare those addresses and values with the table before investigating timing.

**Exercise E.** Introduce a deliberate defect in a spare copy. Use a signed load for the row that gets printed. Find the first milestone that detects it. Now restore the print load and replace the XOR inside the update with OR. Which new milestone first distinguishes those two decoders? Explain both results in terms of previously stored bits.

## 6. Make a real compressed file

```sh
python3 flipbook.py pack films/harbor.txt --save crossing.led
python3 flipbook.py unpack crossing.led
python3 flipbook.py unpack crossing.led | python3 runner.py animation.s > crossing-rows.txt
python3 flipbook.py view crossing-rows.txt --live
```

The save command creates a new binary file and refuses to overwrite an existing one. The unpack command verifies the packet boundaries and converts the bytes to decimal text for the runner. All LED decoding still happens in the assembly program.

Let P count packets, C count changed rows over the whole film, and T count ticks. The packed size in bytes is `1 + 2P + C`. Sending eight bytes on every tick costs `8T`. Here a raw receiver already knows the length of the stream. A third option stores a frame count and, for each storyboard frame, a hold plus a full eight-byte image. That costs `1 + 9P`.

The harbor has 9 packets, 49 row changes and 21 ticks. It lasts 5.25 seconds and occupies 68 bytes. The other two options cost 168 and 82 bytes. The measured difference depends on the baseline. Holding pictures longer helps against per-tick transmission. Only rows that stay unchanged help against full pictures with holds.

**Exercise F.** Make two frames, each held one tick, with eight rows of `#.#.#.#.` followed by eight rows of `.#.#.#.#`. Use the still view. Predict the byte counts for all three formats. Now keep all but one row identical in the second frame. Which format wins each time? What is the break-even number of changed rows per packet against full pictures with holds?

The decoder stores the current eight LED bytes and a fixed number of registers. The number of packets changes its running time while its display storage stays fixed. The Python checker deliberately retains the expected and actual pictures for diagnostics. Those host allocations are separate from the assembly display memory.

## 7. Animate your own lesson 30 drawings

Make a copy of `badge.txt` named `wind.txt`. Change the command `row 2 124` to `row 2 112`. The two drawings now differ at the tip of a flag. Run the following with your completed lesson 30 controller, here named `solution.s`.

```sh
python3 flipbook.py capture solution.s badge.txt wind.txt badge.txt > flag.txt
python3 flipbook.py show flag.txt
python3 flipbook.py pack flag.txt
python3 flipbook.py show flag.txt --asm animation.s --live
```

The capture command runs your controller on each drawing with fresh memory, then writes a complete storyboard. It checks for eight unsigned output rows and complete input consumption. The flag should appear in three poses, with the original pose returning at the end. You can edit the holds in `flag.txt` or use `--hold 3` during capture to change all of them. Drawing files use `#` for comments. Film files use `#` for lit pixels.

**Exercise G.** Which mask and change byte describe the move from the first flag pose to the second? Does the reverse motion require a different change byte? Test your answer by looking at the last two packets.

### Your commission

Make a new five-second scene with at least six different pictures. Aim for 20 ticks and a maximum 70-byte file. Give it a fixed landmark and a moving object. Plan which rows will remain still, draw the key poses and predict the byte count before packing. Then measure it. Try a second design with a different motion path. See how many changed rows you can remove without shortening the story.

Keep the storyboard, the packed file and your assembly program. A classmate can use `unpack`, the runner and `view` to watch your scene without seeing your original art file. This is a bonus project. It has no account, upload or progress code.

When ready, open [the worked answers](answers/ANIMATION.md) for the prediction exercises, an instruction-count analysis and a complete reference decoder.
