# Step-by-step practice

Write a `traces.json` array in unit order inside the course directory. Each unit has one short interactive trace with four to ten steps. Anchor it to one lesson in that unit. The example should use ideas from that lesson and earlier ones. Use a fresh example and data independent of its exercise and solution. Teach a useful idea by showing how state changes, including a boundary case, unexpected outcome or second iteration. Keep the screen readable on a phone. The learner sees a small numbered listing, current state, highlighted line and a prompt, predicts one new value and can check it or reveal the explanation. These activities also work on paper.

Example shape, abbreviated to two steps.

```json
{
  "lesson": 1,
  "title": "Fill a measuring cup",
  "intro": "Start with three cups of flour and no deliveries. Each line is a single instruction in pseudocode. Track the amount remaining.",
  "listing": ["left = left - 2", "sent = sent + 1"],
  "labels": ["left", "sent"],
  "initial": ["3", "0"],
  "steps": [
    {
      "line": 1,
      "prompt": "How much flour is left?",
      "focus": 0,
      "values": ["1", "0"],
      "explain": "Taking two cups from three leaves one. The delivery count changes separately."
    },
    {
      "line": 2,
      "prompt": "How many deliveries have we made?",
      "focus": 1,
      "values": ["1", "1"],
      "explain": "One trip carried both cups, so we count a single delivery."
    }
  ],
  "experiment": "What changes if the first line takes just one cup?",
  "answer": "There will be two cups left. The second line still records one delivery."
}
```

- Use a listing of 3–12 lines, preferably under 50 characters per line. Choose pseudocode (clearly explain its notation), actual instructions, a sequence of events, or a compact snippet. The highlighted line corresponds to the step being attempted. Use one-based `line`. Reuse lines for loops. A step may group some work when the prompt makes that clear. Avoid jumping over unexplained operations.
- Track 2–5 short quantities. Each label, initial value and step result must be a nonempty string. Each step's `values` contains the complete state **after** that action. `focus` is the zero-based index of the watched quantity being predicted. An unchanged result can be instructive. Use short, unambiguous keyboard-friendly answers, ideally a single integer or short word. Comparisons trim surrounding whitespace and ignore case. Describe any required notation. Ask something students can determine from the listing, current state and prompt. Do not put the answer in the prompt.
- In `explain`, teach the reason using the concrete state. Close with a new experiment and a hidden worked answer. Use backticks for inline code in prose only, no HTML. Write original text in the style of the course. Avoid semicolons and colons in prose.
- Check the steps and experiment against an independent model, executable examples or a careful hand trace. No step should require the learner to have opened a hint or solution. Do not change the checker or award progress.
