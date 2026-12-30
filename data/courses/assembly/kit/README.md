# Learn Assembly

Write RV32I integer assembly with the same teaching machine as the [course debugger](https://brianbondy.com/courses/assembly#lab). No processor board, compiler, extra packages or internet connection are required to run the kit. The runner needs Python 3.8 or newer. Use Python 3.9 or newer for the optional extra practice.

## First run

Open a terminal in the unzipped directory. Run the following command, then enter `21` and press Enter. Expect a line containing `42`. On Windows you can substitute `py` for `python3`.

```sh
python3 runner.py hello.s
```

Open `lessons/01/` in your terminal. If you only have the kit, create that folder and copy `starter.s` there as `solution.s`. The full workbook includes this starter. Edit it in a plain-text editor. The runner reads signed decimal integers separated by spaces or newlines. To see execution in detail, use the second command instead of the first. The trace goes to standard error, leaving only the answer in standard output.

```sh
python3 ../../runner.py solution.s
python3 ../../runner.py --trace solution.s
```

To check your work offline, download [assembly.py](https://brianbondy.com/courses/assembly.py) once. Save it beside the runner. Replace `1` with the exercise number. Paste the code from a passing run into that lesson to record progress in your browser.

```sh
python3 ../../assembly.py 1 python3 ../../runner.py solution.s
```

## Make a picture

Return to the kit folder with `cd ../..`. The first command below runs a complete picture demo with no input. The second draws its eight decimal output lines in the terminal. Each `#` represents a lit LED.

```sh
python3 runner.py diamond.s > diamond.out
python3 draw.py view diamond.out
```

When you finish lesson 30, try your drawing controller with the included pennant. These commands use standard shell redirection. In a terminal without input redirection, enter the contents of picture.in when your program requests numbers.

```sh
python3 draw.py encode badge.txt > picture.in
python3 runner.py lessons/30/solution.s < picture.in > picture.out
python3 draw.py view picture.out
```

Expect the rows 126, 110, 124, 112, 64, 64, 64 and 224. Here is the corresponding picture.

```text
.######.
.##.###.
.#####..
.###....
.#......
.#......
.#......
###.....
```

Make your own drawing in a new text file. You can include up to 64 commands, one per line. A comment starts with `#`. Use coordinates from 0 through 7, starting in the top left. Right and down strokes include their starting point and clip at the display edge.

| Command | Effect |
| --- | --- |
| `row y byte` | Replace row y with a number from 0 through 255. |
| `right x y length` | Set 1 to 8 pixels toward the right. |
| `down x y length` | Set 1 to 8 pixels downward. |
| `toggle x y` | Flip one pixel. |

The encoder only packages your instructions. Your program interprets them. Enter the resulting numbers directly in the browser debugger to watch each update.

## Bonus workshop · Make an LED flipbook

Make a compressed LED flipbook. Start with the supplied sailboat, watch a seed bloom and launch a rocket. Then build a decoder in `animation.s` and use your own controller to draw the frames.

```sh
python3 flipbook.py show films/harbor.txt
python3 flipbook.py show films/sprout.txt --live
python3 flipbook.py show films/launch.txt
```

The default player prints stills. The optional `--live` flag plays once in a terminal with ANSI cursor movement. Follow [ANIMATION.md](ANIMATION.md) for the format, the assembly exercises and five local checks. Keep `answers/` for after your attempt. The project is optional and needs no additional software.

## Bonus workshop · Build an RV32I encoder

Open [ENCODING.md](ENCODING.md) after lesson 30. Follow a program from text to fields to four-byte instructions. In the debugger, open **Machine code · inspect the bytes** to see the same layout and check predictions. The offline workshop needs Python 3.9 or newer. Try these commands from the kit folder.

```sh
python3 words.py show examples/stripe.s --answer
python3 runner.py examples/stripe.s
python3 words.py check 1
```

The first command shows the expanded program. The second interprets the source and prints 48. The third points you to the first function in `encoder.py`. Finish seven stages and 133 checks, then recover a missing listing from [a file of bytes](examples/mystery.hex.txt). The encoded words are displayed as text. No native code execution or toolchain installation is needed.

## Reference card

The runner interprets assembly source. Code begins at 4096 and data bytes occupy 0 through 4095. Memory starts clear. Each row occupies one byte starting at address 256, with the leftmost light at bit 7. Aligned little-endian accesses are required. Registers start at zero except for `sp = 4096`. The runner permits 1,024 expanded instructions and 100,000 executed instructions.

Put a service number in `a7`, then issue `ecall`. Service 5 reads one signed decimal number into `a0`, service 1 prints the signed value of `a0` on a line, and service 10 exits. These are course-specific services.

Use lowercase instructions and registers, comma-separated operands, one instruction per line and labels such as `again:`. Use `#` for comments. Source constants may be decimal, hexadecimal with `0x` or binary with `0b`. Only the listed subset is accepted. No assembly directives or external system calls are supported.

```text
add sub slt sltu and or xor sll srl sra   d, a, b
addi slti sltiu andi ori xori            d, a, immediate
slli srli srai                            d, a, shift
lui auipc                                 d, upper
lb lbu lh lhu lw                          d, offset(a)
sb sh sw                                  b, offset(a)
beq bne blt bge bltu bgeu                 a, b, label
jal                                       d, label
jalr                                      d, offset(a)
ecall
```

Most signed immediates and offsets range from −2048 to 2047. Use shift counts from 0 to 31 and upper fields from 0 to 1048575. Write registers as `x0` through `x31` or by their conventional names. The runner also accepts `li d, number`, `mv d, a`, `j label`, `ret` and `nop`.

Read the [course guide](https://brianbondy.com/courses/assembly#guide) for more examples, the [RV32I specification](https://docs.riscv.org/reference/isa/v20260120/unpriv/rv32.html) for instruction behaviour and the [RISC-V ABI](https://riscv-non-isa.github.io/riscv-elf-psabi-doc/) for procedure calls.
