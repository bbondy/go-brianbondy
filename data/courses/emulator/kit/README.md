# Lumen-8 emulator workshop

Build the console that runs Beacon. Everything here works with standard Python 3.9 or later. The cartridge format and language were invented for this course. All ROMs are short text programs you can read and edit.

## First light

1. Unzip the kit. Open a terminal in the directory that contains this file.
2. Run `python3 assemble.py sweep.l8`. Copy the resulting words into the workbook’s Console lab. Select **Load program**, then **Frame**. One pixel should appear at (0, 3). The next frame moves it to (1, 3).
3. Write stand-alone lesson exercises in `solution.py`. Copy reusable parts into `machine.py` as you go. The supplied machine methods deliberately raise errors until you implement them.
4. Starting at lesson 6, run `python3 test_machine.py --through 6`. Increase that number as you progress. To isolate one test, run `python3 test_machine.py Tests.test_fetch`. After lesson 30, `python3 test_machine.py` runs the whole set.
5. Run `python3 console.py sweep.l8`, then `python3 console.py beacon.l8`. Each Enter key advances one frame. For Beacon, enter `d` twice and press Enter six more times. You should catch the light at column 9. There is no real-time deadline in this player.
6. Use `python3 replay.py < catch.txt` to check a saved run. The expected output is in `catch.expected`. Run the lesson 30 checker with `python3 emulator.py 30 python3 replay.py` after downloading the separate checker from the workbook.

On Windows, use `py` for `python3` and run redirection commands in Command Prompt. Alternatively paste the three lines of catch.txt into the program. The lab accepts both Lumen-8 assembly and hex words. The terminal player reads assembly source.

Open [CARTRIDGES.md](CARTRIDGES.md) to change a game's timing, build a delayed echo and search for the shortest solution to a lamp puzzle. You can run `python3 check_lamps.py` before you finish your emulator. Add `--cpu` to verify all 256 targets on your own machine.

## Program a scrolling river

Open [PASSAGE.md](PASSAGE.md) to build **Night Passage** in four stages. Draw a moving river, test collisions and find a route through twelve gates. Copy `passage_start.txt` to `mine.l8`. Keep `passage.l8` intact for the level generator. Run `python3 test_passage.py` for the supplied game or add `--cpu` to try your own implementation of the console.

## One machine, several checkpoints

Keep a copy of `machine.py` after each milestone. The lesson checker grades a small program through standard input. These kit tests call methods on your growing emulator. Use both. A correct answer to a stand-alone exercise can still leave a bug where two instructions interact.

| Through lesson | What the tests now exercise |
| --- | --- |
| 6 | STOP, fetch faults and PC wrapping after the last word |
| 10 | Register transfers, carry, shifts and an unknown opcode |
| 15 | Separate ROM and RAM, indexed loads, memory addition, display rows, PLOT and CLEAR |
| 18 | Branch decisions and the return stack, including faults |
| 22 | Key reads, frame budgets and display persistence across WAIT |
| 28 | Catching the first light in Beacon |
| 30 | A delayed trail in Echo and a complete Lamp puzzle |

When a test fails, read its short program in `test_machine.py`. Try those same words in the Console lab. Step once at a time and record the first difference. For a failure on the third instruction, check the state just after the second. A store may have written to the wrong address before the load even ran.

## Files and conventions

* assemble.py translates labels to even byte addresses. Write one instruction per line. Use uppercase or lowercase mnemonics, decimal or 0x-prefixed hexadecimal operands, and # for comments. Labels are case sensitive. The operand byte of an instruction without an argument is zero. The interpreter ignores this unused byte.
* machine.py is your implementation. The console, tests and replay adapter use it. Preserve the method and field names. The state at reset is zero with an empty stack. Each call to step attempts one instruction and returns a status string. The host stops after FAULT, LIMIT or STOP. A WAIT ends only the current frame.
* sweep.l8, beacon.l8, echo.l8, lamp.l8 and passage.l8 are original cartridges. Modify a copy, rerun the assembler and compare your machine with the browser before and after your change.
* Read the online Guide for the complete instruction reference, bit order and worked traces. A copy of the reference is included as reference.txt.

## Design experiments

* Write a cartridge that draws a border. Verify RAM F0 and F1 are FF, and the next row reads 80 01. Try drawing it twice.
* Change the step of the falling light from five to four. List the target columns until the pattern repeats. Explain why it visits fewer columns.
* Add a pause key in the host by skipping a frame. Compare this with running the same frame with zero buttons. Which one keeps the falling light still?
* Introduce a bug that reads each pixel from the low end of its byte first. Write the smallest cartridge that exposes the bug. Save it next to your implementation as a regression test.
