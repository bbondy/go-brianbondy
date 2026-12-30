# A second target for Chalk

You have written a compiler that can run a program on its own stack machine. A friend has built a console with a tiny screen, two registers and no instruction for multiplying. Can your compiler generate code for it?

In this workshop you will draw an eight-row lantern, allocate memory for a stack that exists only while compiling, translate comparisons using a carry flag, and check every row on the target machine. The program you generate actually performs the calculation. It never looks up the result in a prerecorded list.

## Make a picture first

Open the [Chalk playground](https://brianbondy.com/courses/compiler#lab). Load **Lumen-8 lantern** and click **Build and test cartridge**. The usual Chalk output is a column of numbers. The second backend treats each number as one row of eight pixels. Scroll through the assembly and find the first `CALL draw`.

```text
 24    ...##...
 60    ..####..
126    .######.
129    #......#
165    #.#..#.#
165    #.#..#.#
129    #......#
126    .######.
```

Every light contributes a power of two. From left to right the weights are 128, 64, 32, 16, 8, 4, 2, 1. Add the weights of the lights you want. For example 165 lights columns 0, 2, 5 and 7. Change the two middle rows to look like horizontal bars. Predict the replacement number before looking at the next paragraph.

Using 255 lights the entire row. To make a thinner bar **inside** the outline, try 153. That lights the outside pair and the central pair. Create your own eight rows and ask a classmate to reconstruct your drawing from the generated instructions.

Copy the assembly into **Lumen-8 source** in the [Console lab](https://brianbondy.com/courses/emulator#lab). Assemble and load, then advance eight frames. Watch the first row travel from the bottom to the top. One more Frame returns from the drawing routine and stops the cartridge.

## Your tools

The workshop runs with Python 3.9 or newer. Run commands from the extracted compiler kit. The tests have their own small model of the required instructions, so you can start before completing your emulator or your Chalk front end.

```sh
python3 build_l8.py --answer programs/price.code > price.l8
python3 test_backend.py --answer
python3 test_backend.py 1
```

The first command turns a supplied listing into a cartridge. The second checks the reference implementation. The third tells you which operation to add first. Keep the following files separate.

| File | Role |
| --- | --- |
| `backend.py` | Edit the `lower` function here. |
| `build_l8.py` | Reads a canonical listing, computes addresses, checks that it fits and appends a drawing routine. |
| `test_backend.py` | Runs a growing set of programs and compares every visible frame. |
| `backend_answer.py` | One worked solution. Open after trying a milestone. |

The input is the one-instruction-per-line output of `python3 chalk.py code`. Do not include line numbers. Chalk bytecode indices begin at zero. The driver adds a label `b0`, `b1` and so on at the beginning of each translated block. Use those labels for jumps. A bytecode instruction may expand to several instructions, so twice its index is generally the wrong machine address.

## Define a contract before translating

The CPU stores bytes. Ordinary Chalk has a wider signed range. Accept a listing only if all literals are between 0 and 255 and every executed Chalk result stays in that range. The driver checks the listing by running it first. Chalk has no external input, so the same source will follow the same route on every run. If you later add input, this single run will no longer be enough to establish safety.

Try `print (200 + 100) - 100;`. The final value fits, but the first addition produces 300. An eight-bit machine would wrap it to 44. Even when a later subtraction might mask the problem, a comparison could expose it. The driver therefore refuses the intermediate overflow. Ordinary Chalk still runs it.

A program must fit in 128 words including the display routine. Each word contains an opcode and an operand. Program memory is separate from the 256 bytes of data RAM. Addresses 240 through 255 hold the screen. The drawing routine uses every other byte, leaving the right half dark.

## 1 · Print the top of the stack

The starter already emits `PUSH` and `HALT`. Implement `PRINT`. The helper `lower` returns a list of assembly source lines. It receives `next_slot`, the first unused address immediately above the live stack.

```text
index     bytecode    depth before   next_slot   current top
0         PUSH 165        0              0        empty
1         PRINT           1              1        RAM[0]
2         HALT            0              0        empty
```

Each print loads the current top into register A and calls `draw`. Let the driver account for the pop. The stored byte can stay in RAM until the next push overwrites it.

Look at `display()`. The routine copies A to X to save it. Then it copies the second screen row into the first, the third into the second and so on. After restoring A from X it writes the last row, waits and returns. What would happen if the routine started at the bottom and copied upward? Try reversing the loop in a scratch copy. The same row will spread across the display.

Run `python3 test_backend.py 1`. Pass four examples including ten successive prints. Check why retaining only the last eight rows would miss a wrong first frame.

## 2 · Lay out memory and reuse a dead slot

The driver numbers variables in order of their first `STORE`. Reserve those addresses for the whole program. The first temporary lives immediately after the last variable. It is safe to use the same temporary address again after a value has been consumed.

Trace `let x = 9; print x + (7 - 3);`. With x at address 0, draw this table and fill the final column before running the example.

| Operation | Live stack before | Destination |
| --- | --- | --- |
| PUSH 9 | empty | RAM[1] |
| STORE x | 9 | RAM[0] |
| LOAD x | empty | RAM[1] |
| PUSH 7 | 9 | RAM[2] |
| PUSH 3 | 9, 7 | RAM[3] |
| SUB | 9, 7, 3 | RAM[2] |
| ADD | 9, 4 | RAM[1] |
| PRINT | 13 | display |

For `LOAD` and `STORE`, distinguish an immediate literal (`LDI 4`) from the contents of a location (`LDA 4`). To add, load the left value, use `ADDM` with the address of the right one, and store into the left slot. A binary operation consumes two values and creates one. This makes the original right slot free.

There is no subtract-from-memory instruction. The byte representing the additive inverse of y is `(255 - y + 1) mod 256`. Use `XOR 255` to flip every bit and `ADD 1` to finish. For `SUB`, negate the right operand and add the left one. For `NEG`, store the inverted and incremented value straight back. The preflight lets an executed NEG through only for zero.

Run `python3 test_backend.py 2`. If subtraction fails, try 8 minus 3 and check which value you negated. An equal-operand test alone cannot distinguish the order.

## 3 · Keep a consistent stack at joins

A conditional jump pops its test whether the branch runs or falls through. Load the top into A and branch to the label named by the destination bytecode index if A is zero. Map `JMP` to an unconditional jump. `COUNT` can emit no instructions because the driver already checked the byte value, which always lies within Chalk’s allowed count range.

Why can a linear pass assign stack addresses even with a backward jump? Each statement in canonical Chalk restores the incoming depth. Both arms of an if end with empty stacks. Each trip around a repeat stores its counter in a variable and discards all temporaries before the back edge. Look at `layout` and find the check that compares a jump’s outgoing depth with the destination depth.

Compile `repeat 3 { print 5; }` on paper. Where does the counter live? How many times does the machine test it? There are four tests, including the final zero. Run `python3 test_backend.py 3`.

## 4 · Ask the carry flag a question

Compare unsigned bytes x and y by calculating `255 - x + y`. The possible totals range from zero to 510. The carry bit is one if the total reaches 256. Subtract 255 on both sides and you get `y - x >= 1`, exactly the condition `x < y`.

| x | y | total | carry | low byte plus one, wrapped |
| --- | --- | --- | --- | --- |
| 0 | 255 | 510 | 1 | 255 |
| 128 | 128 | 255 | 0 | 0 |
| 255 | 0 | 0 | 0 | 1 |

For `LT`, branch on carry immediately after the memory addition. For `EQ`, add one and test for zero. Convert the chosen path to 0 or 1 and store the result into the left slot. If two comparisons share a label name the assembler will reject the program. Include the current bytecode index in every internal label.

Run `python3 test_backend.py 4`. The tests include 127 and 128 to catch signed comparisons.

## 5 · Build multiplication from a loop

The left slot holds the multiplicand and the right slot holds the multiplier. The right slot is going away. Use it as a countdown and keep the accumulated product in X.

At the loop head, check this invariant.

```text
X + left × remaining = original left × original right
```

Start with X equal to zero. Exit when remaining is zero. Otherwise subtract one from the countdown and add the left operand to X using A as a temporary. One step reduces the second term by exactly what it adds to the first. Because the result fits and inputs are nonnegative, no partial product exceeds 255. At exit store X into the left slot.

Run `python3 test_backend.py`. A correct solution passes 46 cartridges. Explain why `0 * 255` and `255 * 0` print the same result but can take very different numbers of CPU steps. The browser pauses after 128 uninterrupted instructions. Continue with Frame when this happens. The workshop tests allow 100,000 CPU steps per small example.

## Instruction card for the test machine

Use the following subset in your solution. Write a byte from 0 through 255 using decimal digits or hex with a `0x` prefix. For example, `LDI 165` and `LDI 0xA5` load the same byte. Signs and digit separators are invalid.

Start each label with an ASCII letter or underscore. Continue with ASCII letters, digits or underscores. Put the name on its own line followed immediately by a colon. Use the name alone as the branch operand. Every target must point to an instruction. The assembler checks the whole listing before the machine starts, including branches the example never takes.

| Instruction | Effect |
| --- | --- |
| LDI n, LDX n | Put a constant byte in A or X. |
| LDA n, STA n | Read RAM[n] into A or write A into RAM[n]. |
| TAX, TXA | Copy A to X or X to A. |
| ADD n, ADDM n | Add a constant or a RAM byte to A. Keep the low byte and set C on overflow. |
| SUB n | Subtract a constant. Keep the low byte and set C if there was no borrow. |
| XOR n | Flip the bits in A specified by the mask. |
| JMP, JZ, JNZ, JC | Jump always, on A equal to zero, on A nonzero or on C set. |
| CALL, RET | Save the following address and jump, or return to the saved address. |
| WAIT, STOP | Present a frame or finish. |

## Combine both projects

After finishing the main Chalk kit, translate your own listing.

```sh
python3 chalk.py code programs/stairs.chalk > stairs.code
python3 build_l8.py stairs.code > stairs.l8
```

Copy the result to the Console lab. Or put `stairs.l8` in your completed emulator folder and run `python3 console.py stairs.l8`. The six rows are 1, 3, 6, 10, 15 and 21. Try doubling a number inside a loop to draw a diagonal. Stop before the next doubling would overflow, even if that value would never be printed.

### Stretch project

Design a faster multiplier for the Lumen-8 console using shifts. Extend the small test machine or use your completed emulator to run it. For every pair of bytes with a product under 256, compare the value and number of CPU steps with repeated addition. Which implementation would you put in a game with a strict per-frame budget? Account for both ROM size and worst-case latency.
