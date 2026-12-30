# Debugging workshops

Each project gets a self-contained debugging workshop per unit. These are optional, in addition to the checked lessons. Place a JSON array in `debugging.json` in the course folder, in unit order. Only edit this file for this task.

* Teach the process of isolating a defect. Invent a concrete report, ideally in the course's project, with a **short, complete and safe** reproducer in the normal solution language. It must run as a stand-alone program with no input, external files or dependencies. The assembly program must work on the course runner. No nontermination, unbounded allocation, exceptions, undefined behavior or untrusted code execution. Prefer bugs that can occur naturally, at roughly this unit's difficulty.
* Show at least two trials in the same program, typically one working and one failing. The issue should have a single root cause, not be a mystery about an unstated requirement. Leave the cause for learners to find. Have them predict, reproduce, locate the first wrong state and repair the program themselves. Avoid giving away solutions for checked lessons or repeating their samples. Use fresh scenarios, examples and numbers.
* Include a diagnostic experiment with an observable result. Hide the answer until requested. Explain what failed, the reason and the repair in terms of an invariant or trace. Provide an additional regression test students can apply themselves with a concrete result. Backticks for inline code in prose, blank line between paragraphs, no HTML. Avoid tiny variations on the same bug. One short title, no identifying spoilers.
* Use the format below. Write both programs out in full including imports. Use exact stdout without a final newline. No trailing spaces. Test **both programs** in every entry and check the expected results independently. JSON files use indent 2, Unicode.

```json
[
  {
    "title": "A missing bus",
    "report": "The board must count every bus still available, including a bus departing at the current minute. A driver says departures vanish a minute early. Here are two snapshots at minutes 4 and 5.",
    "broken": "for now in [4, 5]:\n    print(sum(t > now for t in [5, 7]))",
    "actual": "2\n1",
    "expected": "2\n2",
    "investigate": "Pause at minute 5. List the pair of values compared for each bus. Which entry changed since minute 4, and which line decided its fate?",
    "diagnosis": "The first comparison became 5 > 5, which is false. This filter counts only strictly future departures. Including equality keeps the bus for one more minute.",
    "fixed": "for now in [4, 5]:\n    print(sum(t >= now for t in [5, 7]))",
    "regression": "Replace the departures with [5, 5, 8] and try minutes 5 and 6. Both simultaneous departures must be available at 5. The two counts should be 3 and 1."
  }
]
```

Do not reuse the example. Give the context enough precision that an unfamiliar reader can reason out the expected output. The UI will present the report, code and expected output first, then reveal the observed output and investigation separately from the diagnosis and correction. Use Python 3.9+, C++17, course RV32I or Node as appropriate. Assignment IDs are implicit from array order. Do not change lesson numbering, completion, or graded inputs.
