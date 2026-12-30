# Build a machine-code encoder

A colleague saved the bytes of a tiny program and lost the source. The first four bytes are `93 02 40 00`. Can you recover the first instruction? Can you work out where a backward branch lands when the label has disappeared?

Start with a readable program. Build one part of an assembler at a time. By the end you will have a tool that produces bytes for all 38 instructions in the course. Then you can use it in reverse as a check on your detective work.

This optional workshop follows lesson 30. It assumes you know how to read the course assembly, shift and mask a value, and edit a small Python function. You can do the paper exercises with the debugger alone. For the programming project use Python 3.9 or newer, with no extra packages.

## See the destination first

Run these commands from the extracted kit. Use `py` on Windows if needed.

```sh
python3 runner.py examples/tip.s
python3 words.py show examples/tip.s --answer
```

The first command uses the teaching machine to print 24. The second command reads the same source and shows its layout without running it. Here are the first four rows.

```text
  PC  Line  Word      Bytes        Expanded instruction
4096     3  01100293  93 02 10 01  addi t0, zero, 17
4100     4  00b00313  13 03 b0 00  addi t1, zero, 11
4104     5  00628533  33 85 62 00  add a0, t0, t1
4108     6  ffc50513  13 05 c5 ff  addi a0, a0, -4
```

Read across the third row. At byte address 4104 the machine will encounter the instruction from line 5 of the file. Its 32 bits, written as eight hexadecimal digits, are `00628533`. In order of increasing address the four bytes are `33 85 62 00`. You can recover that word by putting each byte in its proper position. Keep the digits inside each byte together.

| Address | Byte | Position in the instruction |
| --- | --- | --- |
| 4104 | `33` | Bits 7 through 0 |
| 4105 | `85` | Bits 15 through 8 |
| 4106 | `62` | Bits 23 through 16 |
| 4107 | `00` | Bits 31 through 24 |

RISC-V arranges the low 16 bits first, followed by the high 16 bits. Each pair of bytes is little-endian. For these 32-bit instructions that puts the least significant byte at the lowest address. The next instruction begins at 4108.

**Try it in the debugger.** In the [Debugger tab](https://brianbondy.com/courses/assembly#lab), select **Machine code · stripe** and choose **Load demo**. Save your current work first. Open **Machine code · inspect the bytes** below the controls. Choose an instruction by its address. Read its fields from high to low. Turn on **Predict each word** to practise converting the fields into one hex word or four spaced bytes. A mismatch points to the highest bit that disagrees.

**Inspect cursor line** finds the first instruction on the line you select in the editor. Use **Next word** to see the second instruction if a single line expands into two. The debugger’s Step and Run commands move the inspection to the next instruction, or to the exit instruction when finished. Browsing words never advances the machine. After an edit choose **Read editor** to refresh the listing.

## Define the boundary of the project

- The supplied `runner.assemble` in `runner.py` reads the course syntax, expands `li`, `mv`, `j`, `ret` and `nop`, checks operands and assigns byte addresses to labels. Code starts at 4096. Comments, blank lines and label definitions occupy no bytes. Each expanded instruction occupies four.
- The new `words.py` driver walks that list once, in address order, including instructions that might never execute. It looks up the operation in `SPECS`, then calls a function in **`encoder.py`**. Edit that file. Keep the function signatures. Use `return` to send results back to the driver.
- The six instruction functions return ordinary Python integers from 0 through `0xffffffff`. The last function joins them into a `bytes` object. The driver displays the bytes as text. A byte listing has no file header, linker, runtime or operating system. Use the course debugger or `runner.py` on the original text for execution.
- The supported operations are the ones on the kit’s [reference card](README.md#reference-card). This project omits compressed instructions, directives, external symbols, relocations and extensions. The classroom services selected by `a7` belong to this runner. The actual `ecall` instruction is always `00000073`, even when the requested service changes.

Start with `python3 words.py check 1`. A reminder about the first missing function means setup worked. Replace the `raise NotImplementedError(...)` line in that function with your code. Save and rerun the command. Keep later functions intact until their stage. The checks are cumulative. They run your local Python functions with known inputs and compare the words with fixed expectations. They never execute the encoded bytes. The expectations were cross-checked with LLVM’s RV32I assembler using the same expanded instructions.

| Stage | Implement | Cumulative checks |
| --- | --- | --- |
| 1 | `r` for three registers | 23 |
| 2 | `i` for immediates, shifts, loads and indirect jumps | 61 |
| 3 | `s` for stores | 73 |
| 4 | `u` for upper fields | 83 |
| 5 | `b` for conditional branches | 110 |
| 6 | `j` for direct jumps | 129 |
| 7 | `image` for the final byte sequence | 133 |

A failure includes the operation, expected word and actual word. For most cases it also identifies the highest differing bit. Find that bit in the diagram for the relevant layout. If a word looks right except for its first two hex digits, begin with the fields around bit 31. Use `--answer` on `check`, `show` or `bytes` to run the worked implementation separately. Paper exercise answers are in [answers/ENCODING.md](answers/ENCODING.md).

## 1 · Put the registers in place

Read `add a0, t0, t1` as a request to write a0 using t0 and t1. Registers have both names and numbers. Here a0 is x10, t0 is x5 and t1 is x6. The input to your encoder contains 10, 5 and 6, regardless of which spelling the programmer chose. The **contents** of t0 and t1 are unknown to the encoder. Each number from 0 through 31 needs five bits.

The opcode identifies a family. For register arithmetic it is `0x33`. Within the family two selectors called `funct3` and `funct7` identify the specific operation. In our table, `spec.high` contains the seven-bit selector. For ADD both selectors are zero.

For example, the driver translates this source line into the call `r(SPECS["add"], 10, 5, 6)`. The first argument, `spec`, is a small record of numbers for that operation. Read a field with a dot, as in `spec.opcode`. Your function can handle every register operation in the table without checking its name.

| Word bits | Field | Binary for this ADD |
| --- | --- | --- |
| 31–25 | `spec.high` | `0000000` |
| 24–20 | `rs2` | `00110` |
| 19–15 | `rs1` | `00101` |
| 14–12 | `spec.funct3` | `000` |
| 11–7 | `rd` | `01010` |
| 6–0 | `spec.opcode` | `0110011` |

Read those digits straight through, then group them into fours. The boundaries of hex digits can cut across fields.

```text
0000000 00110 00101 000 01010 0110011
0000 0000 0110 0010 1000 0101 0011 0011
   0    0    6    2    8    5    3    3
```

**Build it.** In Python, `value << n` places the low bit of value at bit n. Combine nonoverlapping fields with bitwise OR, written `|`. Practise on a smaller puzzle. A label has a three-bit shelf number and a five-bit box number. Shelf 3, box 9 gives `(3 << 5) | 9`, or 105. The reverse check `bits(105, 5, 3)` recovers 3. The supplied `bits(number, low, width)` helper right-shifts and masks for you.

Apply the same idea to all six rows of the table in `r`. Test with `python3 words.py check 1`. The checker includes an instruction that writes zero. It still occupies a complete word even though it cannot change that register.

**Paper 1.** Keep both source registers fixed. Replace ADD with SUB and change the destination to a1. In `SPECS`, SUB has a high selector of 32. Which two bits of the original word change? Write the new word and its four bytes.

## 2 · Give twelve bits two different jobs

The I format has a twelve-bit field where R put its upper selector and second source. See how much stays in place.

```text
31              20 19     15 14     12 11     7 6          0
[    immediate    ] [  rs1  ] [funct3] [  rd  ] [  opcode  ]
```

For `addi t0, t1, -12` the immediate must fit in a signed twelve-bit field. The allowed values are −2048 through 2047. Write −12 as `4096 - 12`, giving 4084, or `0xff4`. The top bit tells the processor to extend the sign when it reconstructs the value. Python’s negative integers have no fixed width, so take exactly the low twelve bits before moving them into place. The assembled word here is `ff430293`.

A load uses the same shape. For `lbu a0, -1(t0)` the register fields are rd = 10 and rs1 = 5. The offset is `fff`. The unsigned part of LBU describes how to extend the loaded byte. The address offset can still be negative. The word is `fff2c503`.

An immediate shift makes a different use of the same space.

```text
31          25 24       20 19     15 14     12 11     7 6          0
[spec.high   ] [  shamt  ] [  rs1  ] [funct3] [  rd  ] [  opcode  ]
```

The low five positions hold a shift count from 0 through 31. For `srli t1, t0, 3` the top seven positions are zero. For `srai t1, t0, 3` they hold 32. Compare `0032d313` with `4032d313`. The difference tells the processor what to fill in from the left.

**Build it.** In `i` choose the twelve-bit pattern first. Use `spec.shift` to recognize the three shift instructions. The remaining fields have the same positions for shifts, ordinary immediates, loads and JALR. Run `python3 words.py check 2`.

**Paper 2.** What is the word for `slli t1, t0, 31`? Why would using a count of 32 put a one in the wrong field? What does `sltiu a0, t0, -1` compare t0 against after the immediate is extended?

## 3 · Split a store around its registers

Consider `sw a0, -12(sp)`. The base rs1 is sp, or x2. The data to write comes from rs2, or x10. The syntax puts the data register first, and your function receives it first too. There is no destination register. The low five positions of the offset can use the space that held rd.

```text
31        25 24    20 19    15 14     12 11       7 6        0
[imm 11..5] [  rs2  ] [ rs1  ] [funct3] [imm 4..0] [ opcode ]
```

The offset −12 still has pattern `111111110100`. Split it into `1111111` and `10100`. The first piece goes at bit 25. The second starts at bit 7. Inserting the two registers, function number 2 and opcode `0x23` yields `fea12a23`. If sp is 4096 the store starts at address 4084. Changing sp changes that address without changing any bit in this instruction.

**Build it.** In `s` extract each piece separately. Watch the order of `rs2` and `rs1`. Run `python3 words.py check 3`. If the checker complains about bit 7, inspect the very lowest bit of the original offset.

**Paper 3.** Encode `sh t1, 34(t0)`. Record the two offset pieces before shifting them. Does storing two bytes mean the number 34 should be divided by two?

## 4 · Count instructions after expansion

LUI and AUIPC have the U layout. Bits 31–12 hold the twenty-bit operand from the source, bits 11–7 hold rd, and bits 6–0 hold the opcode. LUI creates a value with twelve low zeros. AUIPC adds the same shifted field to the address of its own instruction. For example, `auipc t0, 1` at address 4096 produces 8192 in t0. The instruction word itself is `00001297`.

The shorthand `li t1, 2048` needs special care. One ADDI can reach only 2047 above zero. The course assembler chooses two instructions.

```text
lui  t1, 1           00001337     t1 becomes 4096
addi t1, t1, -2048   80030313     t1 becomes 2048
```

Notice the repeated source line number in `python3 words.py show examples/platform.s --answer`. The two addresses are 4104 and 4108. The following ADD begins at 4112. A label attached to the LI names its first instruction.

Other assemblers may choose an equivalent sequence. For example, loading 1 then shifting left 11 places also produces 2048. Compare machine code only after agreeing on the actual expanded instructions.

**Build it.** Use the integer `upper` as supplied to `u`. Shift it into position once. Run `python3 words.py check 4`.

**Paper 4.** Replace the amount 2048 with 2047 in a copy of `examples/platform.s`. Which single instruction replaces the pair? Where does the ADD land? Leave the file open for stage 7.

## 5 · Aim a branch at a label

Run `python3 words.py show examples/stripe.s --answer`. Find `paint` in the source and the BNE in the listing. The label belongs to the store at 4108. The branch is at 4124. To reach the store from the branch, the processor must add `4108 - 4124` to the current PC. That gives a byte distance of −16. Using the address of the next instruction would land four bytes too early.

A conditional branch stores an even distance. Its logical bits are numbered 12 down to 0. Bit 0 is implicitly zero, leaving twelve bits to store. The range of the encoding is −4096 through 4094 in steps of two bytes. The course uses only four-byte instructions, so our labels are four-byte aligned. The largest positive distance divisible by four is 4092. With at most 1024 words in one exercise, the largest actual gap between instructions is also 4092 bytes.

Here is the B layout. Number the bits of the **byte distance** before cutting it up. In this table `d[10:5]` means bits 10 through 5 of that original distance, including both ends.

| Word bits | Source | For `bne t2, zero, paint` |
| --- | --- | --- |
| 31 | `d[12]` | `1` |
| 30–25 | `d[10:5]` | `111111` |
| 24–20 | rs2 | `00000` |
| 19–15 | rs1 | `00111` |
| 14–12 | funct3 | `001` |
| 11–8 | `d[4:1]` | `1000` |
| 7 | `d[11]` | `1` |
| 6–0 | opcode | `1100011` |

The result is `fe0398e3`. To undo the shuffle, put the sign first, then bit 11, then bits 10 through 5, then bits 4 through 1, and finally append a zero. For this instruction you recover `1 1 111111 1000 0`. That is 8176 unsigned. The sign bit is set, so subtract `2 ** 13` to recover −16.

Why use this order? Compare the store and branch layouts. The register fields stay fixed. Both immediate signs occupy bit 31. Much of the middle of each immediate stays in place too. The instruction spends bit 7 on a longer reach because the target cannot be at an odd byte address.

**Build it.** In `b` start from `target - pc`. Let `bits` extract directly from the distance. Extracting bits 4 through 1 already skips bit zero. Dividing the whole distance by two first would skip it twice. Run `python3 words.py check 5`.

**Paper 5.** What distance and word does the following BEQ use? Replace `nop` with `li t1, 2048`. What changes in the branch word? This fragment is for the inspector. It has no exit sequence.

```asm
beq t0, t1, done
nop
done: add a0, t0, t1
```

## 6 · Separate a target from a return address

In `examples/parcel.s` the source line `jal ra, zone` lives at address 4104. The label `zone` is at 4124. One of these questions is answered by the encoded immediate. The other is answered when the instruction runs.

| Question | Calculation | Result |
| --- | --- | --- |
| How far away is the helper? | 4124 − 4104 | +20 bytes |
| Where should the helper return? | 4104 + 4 | 4108 in ra |

The J format needs only a destination register. Its larger immediate uses a signed 21-bit byte distance with bit 0 again implied. This allows even values from −1048576 through 1048574. The course tests include some synthetic addresses to exercise the high bits without making you write a megabyte of instructions.

| Word bits | Source | For a jump of +20 into ra |
| --- | --- | --- |
| 31 | `d[20]` | `0` |
| 30–21 | `d[10:1]` | `0000001010` |
| 20 | `d[11]` | `0` |
| 19–12 | `d[19:12]` | `00000000` |
| 11–7 | rd | `00001` |
| 6–0 | opcode | `1101111` |

The assembled word is `014000ef`. Select it in the inspector to see both the target calculation and link. Then select the final instruction, `ret`. The course expands it to `jalr zero, 0(ra)`, or `00008067`. That uses the I layout from stage 2. JALR adds its signed offset to the register and clears the lowest address bit. With ra holding 4108 and an offset of zero the target is 4108. Writing the new link to x0 discards it. A jump to an address divisible by two but not four would fail the course machine’s alignment rule.

**Build it.** In `j` place the four distance pieces and the register and opcode. Run `python3 words.py check 6`. If short forward jumps pass and longer ones fail, look at the one-bit field between the two larger distance fragments.

**Paper 6.** Keep the instructions in the same places. Replace `jal ra, zone` with `j zone`. What is its word? What happens at `ret` if the original ra was zero? Think about the difference between a correctly encoded instruction and a useful program.

## 7 · Assemble a program into bytes

Finish `image` in `encoder.py`. The driver gives you a list of words in increasing PC order. For each word, extract four bytes starting with the low eight bits. Append each to a `bytearray`. Convert the final buffer to `bytes`. You can also use Python’s integer-to-bytes conversion with an explicit length and byte order.

Here is a small independent example for the buffer operations.

```python
frame = bytearray()
frame.append(12)
frame.append(255)
frozen = bytes(frame)
print(frozen.hex(" "))  # 0c ff
```

Now test the complete encoder.

```sh
python3 words.py check
python3 words.py show examples/stripe.s
python3 words.py bytes examples/stripe.s > stripe.hex.txt
python3 words.py verify examples/stripe.s stripe.hex.txt
python3 runner.py examples/stripe.s
```

Expect 133 checks, a 52-byte program and a printed value of 48. The encoder emits the body of the loop once. The runner executes that body three times. Watch bytes 256 through 258 change to 192, 96 and 48 in the LED panel. Program bytes start at 4096 and are shown in the inspector. The memory viewer shows the separate data region.

**Verify a transcription.** You can also paste **All program bytes** from the inspector into a UTF-8 text file. Use `verify` with the matching source. It accepts pairs of hex digits separated by whitespace and compares them against the reference encoder. Change the first byte of the second word in a copy. The diagnostic should point to 4100. Remove one byte at the end to see the length check. The checker covers every byte, even instructions the program never reaches.

**Paper 7.** Return to your two versions of `examples/platform.s`. Predict both program sizes, the two BNE addresses and their byte distances to `stop`. Will changing the ticket price by one change the printed result by one? Use `show` and the runner to check. Then explain why a comment inserted above the branch moves its source line without moving its PC.

### What this assembler has to remember

Let N be the number of expanded instructions. The first pass records the address of every label and retains the instructions. A second pass resolves targets, including labels defined later. Given a parsed program, encoding visits each instruction once, performs a fixed amount of work, and emits exactly 4N bytes. Both the finished image and the retained instruction list use space proportional to N. A listing writer could emit a row at a time after label resolution, saving the intermediate word list. It would still need some way to discover later labels before printing forward jumps.

## Final challenge · Recover a missing listing

Open [examples/mystery.hex.txt](examples/mystery.hex.txt). Each line contains four bytes. Recover any accepted assembly source whose expansion exactly matches these bytes. No execution of the bytes is needed.

1. Write the addresses in the margin, starting at 4096. Reverse the byte **pairs** on each line to recover the word.
2. Mask off the low seven bits with `word & 0x7f`. Find that family in `SPECS`. For a family with several members, inspect `bits(word, 12, 3)` and any upper selector. Read the registers using the fields of that format.
3. For a twelve-bit signed immediate at least 2048, subtract 4096. For a branch, reconstruct the distance as in stage 5 and add it to that instruction’s address. Attach your own label to the resulting row.
4. Write `recovered.s`. Use the following commands to compare it, inspect any mismatch and test your reading of the program.

```sh
python3 words.py verify recovered.s examples/mystery.hex.txt
python3 words.py show recovered.s
python3 runner.py recovered.s
```

You should match all 36 bytes. Before running the last command, predict the final value in a0 and how many times the branch will be taken. Can you tell from the bytes whether the author wrote `li` or `addi`? Which comments and label names can you recover?

**Stretch project.** Write a small disassembler for just this file’s instruction families. First turn each group of four bytes into a word, collect all branch destinations and name them by their addresses. Then emit assembly, inserting those labels. Use `verify` on the emitted source. Add one more family and a test that fails clearly on an unsupported word.

## Primary references

The [RV32I base integer specification](https://docs.riscv.org/reference/isa/v20260120/unpriv/rv32.html) describes alignment, immediate variants, register operations, control transfer and environment calls. The [instruction listing in the RISC-V ISA manual](https://github.com/riscv/riscv-isa-manual/blob/main/src/unpriv/rv-32-64g.adoc) gives the field locations and selectors. The [manual’s introduction](https://github.com/riscv/riscv-isa-manual/blob/main/src/unpriv/intro.adoc) covers instruction storage order. The official opcode files for [base integer instructions](https://github.com/riscv/riscv-opcodes/blob/master/extensions/rv_i) and [RV32 shifts](https://github.com/riscv/riscv-opcodes/blob/master/extensions/rv32_i) give a second way to check the driver’s table.
