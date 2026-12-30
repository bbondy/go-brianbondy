# Write a Compiler

Build Chalk, an integer language with expressions, variables, conditional blocks and counted loops. The kit needs Python 3.9 or newer. No additional packages are needed. Use `py` on Windows if `python3` is unavailable.

## Get started

Open a terminal in the extracted folder. First run a working example of a tool that consumes your compiler’s eventual output.

```sh
python3 bars.py programs/valley.expected.txt
```

You should see positive values, a dip below zero and a rise back to 16. The source program is in `programs/valley.chalk`. The supplied output gives you a known target while you are still building the language.

Open `pipeline.py`. This file holds the interfaces you will implement. The command-line driver, test cases, sample files and charting tool are ready to use. Each unfinished stage gives a short reminder about where to begin. Run the first test before you edit anything.

```sh
python3 checks.py scan
```

Replace the body of `scan` as you work through the scanner unit. Leave input and output to `chalk.py`. Rerun the test and continue with the next stage after your scanner passes.

## Build in stages

| Lessons | Add to pipeline.py | Test command |
| --- | --- | --- |
| 1–5 | scan(source) → list of (spelling, offset) pairs | `python3 checks.py scan` |
| 6–10 | Parser.expression() → expression tree | `python3 checks.py expr` |
| 11–13 | Parser.program() → list of statement trees | `python3 checks.py parse` |
| 14–15 | resolve(program) → return normally or raise ValueError("NAME") | `python3 checks.py names` |
| 16–20 | generate(program) → list of instruction strings | `python3 checks.py code` |
| 21–25 | execute(code) → one string, with newlines between results | `python3 checks.py vm` |
| 26–30 | Integrate the stages and compare outputs | `python3 checks.py all` |

The command-line driver catches a ValueError and prints `ERROR` followed by its short code. Raise errors from a stage instead of printing them there. Keep optional transformations such as constant folding separate from the canonical generator. The checked step limit depends on the original instructions.

## Inspect each representation

Run each command after implementing its stage. Omit the filename to read standard input. The vm mode expects valid generated instruction lines with trusted structure. Feed it your own compiler’s listing or the supplied example.

```sh
python3 chalk.py scan programs/price.chalk
python3 chalk.py parse programs/price.chalk
python3 chalk.py names programs/price.chalk
python3 chalk.py code programs/price.chalk
python3 chalk.py vm programs/price.code
python3 chalk.py run programs/price.chalk
```

The last two commands should both print 39. If the results differ, compare your listing with `programs/price.code`. The optional `expr` mode reads one expression, without a semicolon. The project uses ASCII source of up to 512 characters, excluding the final input newline.

## Test a complete program

```sh
python3 chalk.py run programs/stairs.chalk > values.txt
python3 bars.py values.txt
```

Change the line that increments step from 1 to 2. Before running, predict the first four values. The original totals are 1, 3, 6 and 10. The changed totals should be 1, 4, 9 and 16.

For the final exercise, download [compiler.py](https://brianbondy.com/courses/compiler.py) beside these files and run the complete checker.

```sh
python3 compiler.py 30 python3 chalk.py run
```

For an earlier standalone exercise, open its numbered folder. For example, run `python3 ../../compiler.py 7 python3 solution.py` from `lessons/07/`. The kit’s internal tests help you combine the parts. They do not generate a site completion code.

## Chalk reference

- Names start with a lowercase ASCII letter and continue with lowercase letters, underscores or digits. Keywords are reserved. A comment begins with `#` and ends with the line.
- Write `let n = 3;`, `set n = n - 1;` and `print n;`. A declaration occurs once at top level, after checking its initializer. Updates and references require a previously declared name.
- Write `if test { ... } else { ... }` and `repeat count { ... }`. Check names in every block. Execute only the selected arm. A repeat evaluates its count once and requires 0 through 1000.
- Highest precedence first, use parentheses, unary minus, multiplication, addition or subtraction, then an optional single comparison `<` or `==`. Comparisons give 0 or 1. Nonzero values are true.
- Signed results must stay between −1000000 and 1000000. A numeral may have leading zeros. The minus sign is a separate token. Reject oversized literals during scanning.
- Tree leaves are integers or strings. Examples include `["neg","n"]`, `["+",2,"n"]`, `["let","n",2]`, `["print","n"]`, `["repeat",3,[]]` and `["if",1,[],[]]`.
- Instructions use zero-based absolute indices. Compile children before operators. STORE and PRINT pop a result. JZ pops its test on either path. COUNT checks the top without consuming it. Append one HALT. Buffer output until it executes. A successful run with no output returns `EMPTY`.
- Failure codes, by stage, are LEX, SYNTAX, NAME, then the first runtime failure among RANGE, COUNT and STEPS. HALT counts toward the 10000-instruction budget. The driver additionally rejects files outside the supplied source size and ASCII limits.

See the [course guide](https://brianbondy.com/courses/compiler#guide) for the complete grammar and instruction templates, or compare your work with the [playground](https://brianbondy.com/courses/compiler#lab).

## Bonus project · Run your compiler on a console

Open [CARTRIDGE.md](CARTRIDGE.md) to build a second backend in five milestones. Turn a bytecode listing into a Lumen-8 program, with each print becoming a row of lights. Try `python3 build_l8.py --answer programs/price.code` before you finish the main compiler. Edit `backend.py` and run `python3 test_backend.py 1` to start. The full suite checks 46 cartridges including jumps, arithmetic, repeated prints and the scrolling display.
