# C++17 companion lessons

In supported projects the optional C++ companion gives readers examples, starter files and a solution in a second language. Python stays available. Put one UTF-8 file per lesson in `cpp/01.json`, `cpp/02.json`, etc. Each file contains these fields.

```json
{
  "title": "Use an expressive title about the C++ technique",
  "body": "Explain a relevant C++ concept from first principles. Explain why you might reach for it here. Use an independent example. Mention common traps and teach the syntax you introduce.",
  "code": "A complete small runnable C++17 demo with no input",
  "caption": "Trace the demo and explain its output. A small change for the learner to try with a predicted result is often helpful.",
  "output": "Exact demo output with no final newline",
  "starter": "A compilable C++17 starter that only handles reading the data or setting the stage, without giving away the exercise",
  "solution": {
    "title": "Name of approach",
    "note": "Explain what is specific to this implementation. Include time and space bounds where useful.",
    "code": "Complete stand-alone solution for one case. Read standard input, print exactly the result."
  }
}
```

* Keep the background material clearly distinct from solving the checked exercise. Teach one idiom well per lesson. Bridge from previous C++ techniques and avoid duplicating content. Focus on understanding and experiments, not API lists. Use backticks for inline code in prose and blank lines between paragraphs, no HTML. Write JSON with two space indentation and literal Unicode.
* Use readable, portable C++17 with explicit standard headers, no extensions or third-party packages. Use meaningful names, ordinary formatting and comments on non-obvious decisions. Respect all bounds, tie-breakers and specifications. Mask or widen arithmetic as needed. Avoid undefined behavior. Match the lesson's algorithmic learning objective, even where a library call could solve the exercise. A different algorithm from the existing Python is fine if equally good and explained.
* Compile demos, starters and solutions with `c++ -std=c++17 -Wall -Wextra -pedantic` in a temporary directory. Run demos, solutions with sample and all cases, and try additional independent edge and randomized cases. Avoid excessive concurrency. Resolve mismatches with the full text of the lesson, and report any defects in the original data to the parent rather than silently accommodating them. Source is all we commit. Do not edit existing lessons.
