# Night shift · Worked answers

Run these commands from the kit folder, one level above this file. Keep your own `animation.s` beside the runner.

```sh
python3 flipbook.py check answers/animation.s
python3 flipbook.py show films/sprout.txt --asm answers/animation.s
python3 flipbook.py show films/launch.txt --asm answers/animation.s --live
```

The [reference decoder](animation.s) uses two leaf routines. Read it once to find the loops. Read it again to identify which state must survive every call.

## A · Move the kite tail

Holds of 2 and 3 make five ticks, lasting 1.25 seconds. The seventh row is y = 6. At x = 3 the pixel contributes `128 >> 3 = 16`. Moving it right to x = 4 makes it worth 8. The old pixel turns off and the new one turns on. Both bits appear in the change byte, `16 XOR 8 = 24`.

Here is the complete packed input if you changed only the last lit pixel in the original kite.

```text
2
2 254 16 56 124 56 16 8 16
3 2 24
```

The first packet selects all rows except the empty bottom row. The second selects only row 6. The two packets plus the count occupy 13 bytes.

## B · Separate row selection from pixel selection

Mask `36 = 00100100` selects y = 2 and y = 5. Add 256 to obtain addresses 258 and 261. The first payload byte belongs to the smaller address. Each old row was all ones, so XOR clears every position named by the payload.

| Address | Old | Change | New | Printed |
| --- | --- | --- | --- | --- |
| 258 | `11111111` | `00001100` | `11110011` | 243 |
| 261 | `11111111` | `10000000` | `01111111` | 127 |

The hold is three ticks. The packet produces 24 printed numbers. Other rows retain their old values. The following two-packet input establishes the two old rows in a fresh machine and then runs the example.

```text
2
1 36 255 255
3 36 12 128
```

## C · End the scan with the selector

In the reference decoder `t0` holds the address and `t1` holds the selector. The values of `t1` at the start of an iteration are 128, 64, 32, 16, 8, 4, 2 and 1. After the eighth logical right shift it becomes zero. A separate row counter would require another register unless you reused a value you no longer need. A loop comparing the pointer to an end address is another valid approach.

Starting at 1 and shifting right immediately produces zero. Such a loop visits just one row, and the tested bit describes the bottom row while the pointer is still at the top. A one-pixel test in each corner isolates these orientation errors quickly.

The invariant before iteration y is that the pointer equals `256 + y`, the selector equals `128 >> y` and every selected row above y has consumed exactly one byte. A miss preserves that last fact without any input. A hit consumes a byte and stores the updated row. Advancing the pointer and selector together restores the invariant for the next row.

## D · Hold and erase

```text
4
1 128 128
1 128 192
1 0
1 128 64
```

The top row takes the values 128, 64, 64, 0. The third packet has no payload. In the fourth packet, XOR with the current row itself clears every set bit. All other rows stay zero. One way to shorten this particular file is to change the second hold to 2, remove the third packet and change the packet count to 3. That saves the two header bytes of the removed packet.

There is a limit to merging adjacent identical pictures. If their total duration exceeds eight ticks, at least one additional packet is required. A zero mask carries the extra time without another row payload.

## E · Find the first divergent byte

A signed `lb` sign-extends the high bit of a byte. The unlit sign in milestone 1 still reads as zero. In milestone 2 the top-left light has value 128. The same bit pattern read by `lb` becomes −128. The last row of the unsigned-edge case would become −1. Use `lbu` for the print load.

Using OR in the update passes the first three milestones because each transition starts at zero. Milestone 4's side step requires an erase. In binary the old byte is `10000000` and the change is `11000000`. OR produces `11000000`, leaving the old light lit. XOR produces `01000000`, the required 64.

For a third experiment, move the `tick` label just before the call to `patch_rows`. A one-tick picture behaves identically. Holding a picture now attempts to consume the same packet's changes a second time. On the two-tick diagonal test, the first additional read runs past the input. On a longer reel such a bug could silently consume another packet's header.

## F · Count every byte

There are two packets and two ticks. The first pattern changes eight initially dark rows. The second pattern changes every row again. For the variation, the second pattern changes only one row.

| Method | All rows change | Only one changes in packet two |
| --- | --- | --- |
| Raw ticks, `8T` | 16 | 16 |
| Full frames plus holds, `1 + 9P` | 19 | 19 |
| Mask and XOR, `1 + 2P + C` | 21 | 14 |

Against full frames with holds, the count byte and the hold byte per picture cancel out. The comparison becomes `P + C` versus `8P`. The average number of changed rows must be below seven for the mask scheme to win. Exactly seven gives a tie.

A byte per changed row could also hold its replacement value. With this format XOR and replacement have the same encoded size. Omitting unchanged rows and recording holds generate the savings. XOR adds a useful property for a player. Applying the same delta twice restores the earlier picture. A reverse player would also need a way to find the previous packet and the appropriate hold. A table of packet offsets trades additional space for fast reverse access.

## G · Send a fluttering flag

The modified drawing changes only row 2. The mask is `128 >> 2 = 32`. The values are 124 and 112, and `124 XOR 112 = 12`. Reversing the order gives the same result. After the initial picture, the next two packets are identical.

```text
3
2 255 126 110 124 112 64 64 64 224
2 32 12
2 32 12
```

At two ticks per picture, the clip needs 17 bytes compared with 48 uncompressed tick bytes. The encoder starts from blank only at the beginning of the film. The drawing controller starts fresh for each picture during capture. That separation lets you compose independent drawings and compress the differences afterward.

## Predict the work of the machine

The reference decoder has 39 expanded instructions. The following accounting applies to that implementation. Each service call counts as one instruction on the teaching machine. Actual host time includes the interpreter and rendering.

| Portion | Instructions |
| --- | --- |
| Initialize the base and packet count, then eventually exit | 6 per film |
| Read two fields, call the update, finish a packet | 8 per packet |
| Set up the mask sweep, run eight five-instruction tests and return | 44 per packet |
| Read a delta, load, XOR and store | 4 per changed row |
| Call the sender, set it up, send eight rows, return and count down | 47 per tick |

With P packets, C changed rows and T ticks, execution costs `6 + 52P + 4C + 47T` instructions. The spark film has P = 2, C = 3 and T = 3. Its final trace line starts with 263. The maximum case has 32 packets, 256 changed rows and 256 ticks. That gives 14,726 instructions, well below the 100,000-instruction ceiling.

This calculation also gives a design clue. A long hold adds no payload bytes but still sends eight values on each tick. If you controlled the display hardware, you might store the picture once and provide a timer. That would reduce transfers at the cost of a different interface. Keep the original eight outputs per tick for the course checker.

### A possible five-second commission

Start from `films/harbor.txt` and shorten the final hold from 4 to 3. The 49 changed rows and nine packets stay the same, so the compressed file still occupies 68 bytes. Playback drops from 21 ticks to 20. To create an original version, try a boat passing a stationary pier. Moving only the boat across three rows leaves five rows available for a landmark that costs bytes only on its first appearance.
