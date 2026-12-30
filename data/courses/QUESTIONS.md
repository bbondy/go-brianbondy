# Short practice questions

Put supplemental questions in `questions.json` inside the appropriate data/courses/<id> directory. Use one JSON array in lesson order. One original question per lesson. Example element:

    {
      "prompt": "A four-slot queue holds C, D and E in logical order. The head points to slot 3, counting from zero. Which slot takes the next arrival?",
      "choices": [
        ["0", "After slot 3 the line wraps. Slot 0 already holds D."],
        ["2", "C, D and E occupy slots 3, 0 and 1. The next arrival uses the one remaining slot, 2."],
        ["3", "The head still marks the next departure. Writing there would discard C."]
      ],
      "answer": 1
    }

Each choice is a pair of text and specific, instructive feedback. Three plausible choices. The answer is a zero-based index, vary its position. Use the `code` field only when useful to show a short plain-text code sample or a diagram above the question. Backticks are supported inside prose. No HTML. Write a concrete mini-experiment, calculation, trace or debugging question which tests understanding of the lesson before tackling the main exercise, without revealing the solution or requiring that students have seen later lessons. Use fresh examples and numbers unrelated to the checked sample. Check that exactly one answer is correct. Learners see feedback on each attempt, can retry and may skip these warmups. Course completion still depends on code checks alone.
