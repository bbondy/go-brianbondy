# Machine-code workshop · worked answers

Try [the seven stages](../ENCODING.md) before reading these notes. The complete Python implementation is in [encoder.py](encoder.py). The examples below use the exact shorthand expansions from the course runner.

## 1 · Change a register and an operation

The original `add a0, t0, t1` has word `00628533`. The new destination a1 is x11, one above the original x10. In binary, `01010` becomes `01011`. That flips the lowest bit of rd, at word bit 7. The change adds `0x80`.

SUB uses the same low selector as ADD. Its high selector has value 32, or `0100000`. Within the field beginning at bit 25, selector bit 5 contributes at word bit 30. That adds `0x40000000`.

```text
  00628533
+ 00000080
+ 40000000
= 406285b3     bytes b3 85 62 40
```

These additions work because the two changed positions were zero. In an encoder, compose fields from scratch or clear the destination field before replacing it. Simply ORing a new register into an existing word would leave any old one bits behind.

## 2 · Know the field width

For `slli t1, t0, 31` use rd = 6 and rs1 = 5. The upper selector is zero and the shift count is `11111`. The three-bit function number is 1.

```text
0000000 11111 00101 001 00110 0010011
01f29313     bytes 13 93 f2 01
```

Writing 32 directly in the same position would set bit 25. That position belongs to the upper selector. Masking 32 down to five bits instead would silently request a shift of zero. The parser rejects 32 before encoding.

The twelve-bit pattern for −1 is all ones. Sign extension fills the whole register with ones. The unsigned comparison in `sltiu a0, t0, -1` treats that as 4294967295. Every pattern except that maximum is smaller. The word is `fff2b513`.

## 3 · Write one halfword

For `sh t1, 34(t0)` the twelve-bit offset is `000000100010`. The upper seven bits give 1 and the low five give 2. The offset counts bytes. Halfword alignment requires an even effective address on the course machine. It does not change how the offset is measured.

```text
0000001 00110 00101 001 00010 0100011
02629123     bytes 23 91 62 02
```

The base comes from t0 = x5. The value to store comes from t1 = x6. Try decoding the register fields from your answer to catch accidental swaps.

## 4 · Cross the immediate boundary

For 2047, the entire literal fits in a signed twelve-bit field. The assembler emits `addi t1, zero, 2047`, or `7ff00313`, at address 4104. The ADD moves to 4108. With 2048 the two words beginning at 4104 and 4108 were `00001337` and `80030313`. The ADD then began at 4112.

Both sequences give the intended amount. The price of a single extra unit in the source is an extra four bytes in this particular expansion.

## 5 · Skip a different number of instructions

The branch starts at 4096. When the skipped instruction is NOP, `done` is at 4104. The distance is +8. Bits 4 through 1 of that distance hold 4. The word is `00628463`.

The two instructions for `li t1, 2048` push `done` to 4108. The new distance is +12. Bits 4 through 1 now hold 6, giving `00628663`. Comparing the two words reveals a single changed bit at position 9.

A useful reverse check is to extract `bits(word, 8, 4)`. Here all other distance fragments are zero. Shifting that extracted value left one place recovers the respective byte distances.

## 6 · Lose the link

Both instructions jump forward 20 bytes. Changing the destination from x1 to x0 clears bit 7. The original `014000ef` becomes `0140006f`, with bytes `6f 00 40 01`.

The helper still extracts 10 from the tag. The return tries to jump using ra, which remains zero. The runner then reports that PC 0 has no instruction. No print instruction has executed. A jump that will never return can use x0. This caller needs the link.

## 7 · Compare the two fares

| Quantity | Price 2048 | Price 2047 |
| --- | --- | --- |
| Expanded words | 11 | 10 |
| Bytes | 44 | 40 |
| Address of `stop` | 4104 | 4104 |
| Address of BNE | 4120 | 4116 |
| Distance | −16 | −12 |
| BNE word | `fe0298e3` | `fe029ae3` |
| Printed result | 4102 | 4100 |

The initial total is 6. The loop adds the chosen amount twice, so lowering the price by one lowers the final total by two. The shorter expansion moves every subsequent instruction four bytes earlier. The label still marks the same first instruction of the loop. The negative branch distance therefore shrinks in magnitude. A comment alone changes the displayed line numbers and contributes no instruction bits.

To compare complete byte sequences, see [tip](tip.hex.txt), [stripe](stripe.hex.txt), [parcel](parcel.hex.txt) and [platform](platform.hex.txt). Each file uses the four-byte rows accepted by `words.py verify`.

## Recover the source

The first four bytes `93 02 40 00` give word `00400293`. Its low seven bits give `0x13`, the register-immediate arithmetic family. The three-bit selector is zero, so this is ADDI. The destination is x5 and the source is x0. The upper twelve bits hold 4. Both `addi t0, zero, 4` and `li t0, 4` would produce this word.

| PC | Word | One reading |
| --- | --- | --- |
| 4096 | `00400293` | `addi t0, zero, 4` |
| 4100 | `00000513` | `addi a0, zero, 0` |
| 4104 | `00550533` | `add a0, a0, t0` |
| 4108 | `fff28293` | `addi t0, t0, -1` |
| 4112 | `fe029ce3` | `bne t0, zero, again` |
| 4116 | `00100893` | `addi a7, zero, 1` |
| 4120 | `00000073` | `ecall` |
| 4124 | `00a00893` | `addi a7, zero, 10` |
| 4128 | `00000073` | `ecall` |

The branch fragments in distance order are `1 1 111111 1100 0`. Their signed value is `8184 - 8192`, or −8. Move from 4112 back to 4104 and attach `again` to the ADD. The word contains enough information to find this destination. The author’s preferred name, comments and choice of shorthand were lost during assembly.

The loop adds 4, 3, 2 and 1. The branch executes four times, taking the jump three times. Register a0 holds 10. The fourth test reaches the print and exit sequence.

```sh
python3 words.py verify answers/mystery.s examples/mystery.hex.txt
python3 words.py show answers/mystery.s --answer
python3 runner.py answers/mystery.s
```

The recovered listing is in [mystery.s](mystery.s). To test your understanding, change only the first instruction to load 5. The new first word is `00500293`, with bytes `93 02 50 00`. The loop now accumulates 15. Its branch word stays unchanged because the address layout is identical.
