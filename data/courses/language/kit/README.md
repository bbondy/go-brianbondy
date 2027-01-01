# Sprig · A small expression language

Every file is one expression. Sprig has integer arithmetic, boolean comparisons, lexical scope, first-class functions, named recursion and a budget for evaluation. All the Python files use Python 3.9 or newer and the standard library. You can work offline.

## Start with a running interpreter

Open a terminal in this folder. Use a POSIX shell or Windows Command Prompt for the redirections below. On Windows, `py` usually works in place of `python3`. With PowerShell, use `Get-Content closure.spr | py sprig.py`.

```sh
python3 test_sprig.py 0
python3 sprig.py < closure.spr
python3 sprig.py --tree < factorial.spr
python3 sprig.py --trace < iterate.spr
python3 sprig.py --grammar
```

Expect 6, 24 and 48 from the three programs. Trace mode prints the parser stack with its top on the right, followed by lookahead and action. During evaluation the first column gives remaining fuel, the second names the active expression, and the rest of the line shows visible variable names. The final line is the result. The browser’s Sprig studio adds source highlighting, visible values and a slider.

- **closure.spr** defines a function while x is four, then calls it where x is nine. Change the argument to x. Predict the values supplied by caller and definition environment separately. Expect 13.
- **factorial.spr** runs four nested calls. Change the initial four to zero. The comparison succeeds immediately, giving one. Run the original file with `--fuel 5` to see a stopped computation.
- **iterate.spr** passes a function as an argument and returns another function. Applying `twice` to `grow` gives two doublings. Applying `twice` again gives four doublings. Three becomes 6, 12, 24 and 48. Replace `n * 2` with `n + 3` and expect 15.

## Install your work in stages

1. Finish a lesson in `solution.py` and check the standalone JSON exercise.
2. Copy your function, including any nested helpers, into `rules.py` in place of that placeholder. Keep the name and argument order. Keep any imports it needs inside the function. Omit the command-line adapter. This keeps each function independent.
3. Run `python3 test_sprig.py 1` after the first lesson. Raise the number as you install each consecutive function. The tests use seeded examples and complete language programs. They combine your first N functions with reference functions after N.
4. Use `python3 sprig.py --through 1 < closure.spr` to run a program with that same mixture. Plain `python3 sprig.py` always selects the reference. For a program using only your own 30 lesson functions, use `--through 30`.
5. For a single installed exercise use `python3 run.py 7` and supply the lesson’s JSON input, ending input with Ctrl+D on a fresh line or Ctrl+Z then Enter on Windows. This also works before installing earlier lessons. If you have the terminal checker, put it beside `run.py` and try `python3 language.py 7 python3 run.py 7`.

`run.py` reads a JSON argument list. `sprig.py` reads Sprig source. This distinction matters. The final checked task evaluates an already prepared tree. The full kit program constructs that tree from your source, runs a component interpreter and compares successful in-range runs against the independently assembled final evaluator when all functions are installed. The kit skips that comparison on exhausted fuel and its additional integer limit. The milestone tests exercise fuel exhaustion directly.

### What each group contributes

| Lessons | Build milestone | How to investigate |
| --- | --- | --- |
| 1–5 | Source coordinates, token spellings, punctuation and classification | In a copy of `closure.spr` split the arrow with a space. A stray greater-than sign stops scanning. |
| 6–10 | Leftmost replay, tree yield, ambiguity count, nullable and FIRST | With `--grammar` find four nullable suffixes and the five possible binary trees for four operands before adding grouping rules. |
| 11–15 | FOLLOW, prediction, table checks and two parser runs | Trace `f(8)`. Its grammar is legal even when its lookup fails. Delete the last parenthesis and try again. |
| 16–20 | Calls, products, lower-precedence folds, compact nodes and primitive semantics | Compare `10 - 2 * 3` and `(10 - 2) * 3` with `--tree`. The answers are four and 24. |
| 21–25 | Visible bindings, dependency analysis and local evaluation | Evaluate `let a = 3 in (let a = a + 1 in a) * a`. A leaked inner binding would give 16 instead of 12. |
| 26–30 | Captures, application, recursion, budget and whole-tree evaluation | Use `iterate.spr` to trace a returned closure with no global names. Inspect the first call that applies grow. |

Read `sprig.py` from `GRAMMAR` downward. The recognizer checks the token sequence. The stack replay records every chosen production. Those productions are evaluated again as a leftmost derivation and used to build a concrete parse tree. Its yield must match the token spellings. The tree builder lowers the concrete nodes in postorder. The interpreter evaluates the resulting compact tree.

These redundant checks make different stages independently testable on small programs. Production interpreters often combine passes. The component evaluator retains only relevant captured bindings. The final exercise can retain the whole immutable environment. Those choices produce identical answers for this pure language.

## Language reference

Lowercase letters begin names. Later characters may include digits or underscores. Keywords reserve whole spellings. Integers are nonnegative decimal literals. Use subtraction from zero for negative values. Whitespace separates adjacent names or numbers and is otherwise ignored. No comments, strings or implicit conversions are defined.

```text
E → let id = E in E
  | if E then E else E
  | fn id => E
  | rec id id => E in E
  | S R
R → < S | ε
S → P T
T → + P T | - P T | ε
P → A M
M → * A M | ε
A → B K
K → ( E ) K | ε
B → id | num | true | false | ( E )
```

The scanner returns a spelling and zero-based offset per token. The grammar sees token kinds. Sums, products and chained calls group left. Comparison is strict and has only one slot per expression level. Parentheses open a fresh expression. For example, `(fn x => x + 1)(8)` returns nine.

Let evaluates its initializer in the surrounding environment. If evaluates just one arm after the test. All binary operators require integers. Arithmetic returns integers and comparison returns a boolean. A function captures bindings at definition. A call evaluates the callee and then the argument before applying the captured function. A recursive declaration introduces the function in its body and its use expression. Its parameter exists only while running the body. Equal function and parameter names give a duplicate error when the declaration is evaluated.

The command prints a JSON number or boolean, `"function"` for a returned function, or `"unbound"`, `"duplicate"`, `"type"`, `"fuel"` or `"integer limit"` for a runtime problem. Syntax errors report a line and column. The kit takes up to 2,000 ASCII characters, 180 tokens, nine digits per literal, 512 bits of integer magnitude and 0–500 fuel units. Visits to AST nodes cost one unit each. CLI fuel defaults to 300. The standalone lessons have their own small input limits. In particular, the final exercise caps fuel at 300. Test trusted learner programs locally.

## When a lesson passes but integration fails

The small exercises isolate one decision at a time. Their examples can use simpler data than the whole interpreter. The kit calls the same functions on larger structures, including nested values that never occur in some of the standalone exercises. These checks help locate an assumption that is too narrow.

| Where to look | What the complete interpreter passes | What to try |
| --- | --- | --- |
| Grammar rules | Punctuation as terminals, longer right sides and a 62-entry prediction table | Identify a nonterminal by its uppercase name. Iterate over the supplied table. Try a function arrow and a recursive declaration. |
| Tree builders | A complete subtree wherever a lesson might give a leaf | Leave existing children intact. Try `(1 + 2) * (3 + 4)` and inspect the nested tree. |
| Name resolution | Whole identifier spellings such as `rate_7` | Compare entire keys. Try `let rate_7 = 5 in rate_7`. |
| Captures and calls | Function records as well as numbers and booleans | Keep values intact. Check `iterate.spr` to see a function used as an argument. |
| Type checks | Closures in places that demand a boolean or integer | Check for the exact accepted type. Both `if (fn n => n) then 1 else 2` and `(fn x => x) + 3` give a type error. |

Compare adjacent stages on the same source. If `--through 16` works and `--through 17` breaks, inspect the inputs to `products` before changing the rest of the parser. The first difference may be a shape assumption, a mutation of a shared child or a case involving an implicit host-language conversion.

## Optional design workshop · A short-circuit operation

A weather station should authorize a launch only when two tests succeed. The second test reads a sensor that is unavailable during maintenance. Invent a form `both ready and windy` with these rules.

- Evaluate ready once. If it is false, return false without reading windy.
- If ready is true, evaluate windy and require a boolean result.
- An evaluated nonboolean operand is a type error. An unbound name fails only when read.

Work in a copy of this folder. Keep the original language available for grading. This exercise adds syntax to the Python kit only. The browser lab will still expect the original language.

### 1. Write counterexamples before code

| Source | Expected |
| --- | --- |
| `both true and false` | `false` |
| `both false and absent` | `false` |
| `both true and absent` | `"unbound"` |
| `both 0 and true` | `"type"` |
| `both true and 4` | `"type"` |
| `both 1 < 2 and both true and 3 < 5` | `true` |

Would `if ready then windy else false` pass all six? It returns four on the fifth row. Even a correct short-circuit can miss a type check.

### 2. Change the vocabulary and grammar

Reserve `both` and `and` in `category`. Use `reference.py` for a reference-only run or `rules.py` with all 30 functions installed. Rerun a program using the appropriate `--through` value. Check that `bothy` is still a name. Add the production below to `GRAMMAR`.

```python
["E", ["both", "E", "and", "E"]],
```

Use `--grammar` to check that `both` enters FIRST(E) and `and` enters FOLLOW(E). Why does no earlier alternative predict `both`? Giving both words reserved token kinds prevents a collision with id. The shorter language treats them as ordinary names. This is a compatibility cost worth recording in a language release.

### 3. Lower to existing decisions

In `lower`, just before the final `return r.compact(kids)`, recognize the leading keyword. Create a nested conditional using already lowered children.

```python
if tag == "E" and kids[0] == "both":
    left, right = kids[1], kids[3]
    check_right = ["if", right, ["bool", True], ["bool", False]]
    return ["if", left, check_right, ["bool", False]]
```

The new rule contains four symbols, `both E and E`. Its tests are in slots one and three. In a parser with production numbers, a grammar edit could also renumber later alternatives. Here we select by the leading keyword and tag.

The outer test runs exactly once. Its false branch never touches the right operand. If the outer test succeeds, using right as an inner test enforces the second boolean check. Neither evaluator needs a new node kind. Try the six programs and inspect the trees.

### 4. Account for the tradeoff

Run `both true and true` with four and then five units of fuel. Its expansion visits the outer if, the left literal, the inner if, the right literal and a final true literal. Only the second budget is sufficient. `both false and absent` needs three visits. A primitive both node could stop after two visits on that path. A source-level operation and a translation to existing operations can therefore agree on values yet disagree near a resource limit.

For a larger extension, add a true primitive node to each evaluator and the free-name analysis. Specify its step cost first. Use the first six cases as regression tests, then add two fuel-boundary tests of your own.
