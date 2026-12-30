# Project workbook source

Create one directory per course inside data/courses. Commit human-readable UTF-8 JSON (indent 2, literal Unicode) as the source. No HTML in text. Wrap inline code in backticks. Avoid canned prose. Use diagrams, real worked examples and precise concrete tasks. No metadata like "Lorem", TODO prose, or references to internal tooling.

course.json example (all fields required unless specified)

    {
      "title": "Learn Assembly",
      "intro": "Engaging invitation with a concrete outcome",
      "prerequisites": "Specific prior knowledge and tools",
      "language": "Python 3",
      "setup": "Exact directions to run an example or solution. Use backticks and blank lines for paragraphs.",
      "command": "python3 solution.py",
      "project": "What you build and how to assemble the milestones",
      "units": [
        {"title":"...","goal":"...","review":"Self-test or milestone directions after this unit"}
      ],
      "guide": [
        {"title":"...","body":"...","code":"optional multiline code"}
      ],
      "references": [{"title":"...","url":"https://..."}],
      "lab": "Short name for interactive tab",
      "kit": "What the downloadable starter kit contains and how to use it"
    }

Only references is optional here. Each project workbook has a lab and a kit. Use guide for course-specific reference, troubleshooting, cheat sheet, or synthesis. Each unit includes a practical project goal. Include at least one guide section. Write lab.js ES module exporting function mount(root) to render into an empty div and optionally return cleanup() called before navigating away. No globals, remote calls, eval, or external dependencies. Add a sibling lab.css scoped under .course-lab. The arcade course shares its CSS with the kit. Backtick markup only in prose. The server will serve lab.js from /static/courses/SLUG/lab.js. Write files under kit/ with README.md, starter files and everything needed. They will be zipped automatically for /static/courses/SLUG/kit.zip. The assembly runner can be placed in kit/runner.py and also linked standalone.

lessons/01.json, lessons/02.json etc, consecutive. Number from filename, no number field. One JSON object per lesson. All fields required except explicitly optional. Use source code strings with newlines. Text paragraphs separated by blank lines. The learner interface displays the fields in this order.

    {
      "unit": 1,
      "title": "A specific descriptive title",
      "goal": "Short and concrete learning objective",
      "sections": [
        {"title":"...", "body":"Explain the concept from first principles with an independent worked example. More paragraphs welcome.", "code":"optional runnable example or pseudocode", "caption":"optional trace or explanation after code", "table":[["optional header","column"],["row","value"]]}
      ],
      "task": "Clear instruction describing what to implement",
      "input": "Precise stdin format plus constraints. A generic valid-input guarantee is provided by the renderer.",
      "output": "Precise stdout format including ties etc.",
      "sample": {"input":"1 2", "output":"3", "explanation":"Trace the calculation."},
      "starter": "Starter code that handles input or setup without giving away the solution.",
      "hint": "A clue without the full answer.",
      "why": "Reasoning or proof, edge cases, pitfalls. This is hidden inside hint.",
      "solutions": [
        {"title":"Name of approach", "note":"Why you might choose this approach. Complexity when helpful.", "code":"Full runnable program for one case."}
      ],
      "build": "Concrete independent follow-up project step or experiment and what success looks like.",
      "cases": [["1 3","4"],["5 -2","3"]]
    }

Write at least 2 sections of focused, substantial instruction per lesson. The body of each may contain multiple paragraphs. Use language-specific example code for new constructs in a different context from the exercise. Offer one or two solutions, a second only when genuinely distinct and just as good. Use plain ASCII for test I/O. Use nonempty case inputs/outputs with no trailing newline (checker adds/permits one), no trailing spaces. At least 5 unique checked cases per exercise, in addition to sample. Cover boundary conditions, invalid outputs and typical bugs. Author expected results independently, then test by compiling/executing all solutions against sample and cases. No external packages. Avoid dynamic code execution. Code should terminate quickly. Use only course-local files for content and labs. The last case of the last lesson is reserved for the final exercise, so include at least six distinct cases in that lesson.

## Practice questions

Include one [interactive trace](TRACES.md) and one test design challenge per unit. Each project kit also provides a standalone `extra_cases.py` with `generate(lesson, seed)` returning input and expected output strings, without final newlines. Use a local seeded generator and Python 3.9 or later. Test every generated input against the lesson contract, including any failure behavior specified by the task. Run `python3 scripts/check_workbooks.py --practice 10` and add `--cpp` in a separate run for the C++ companion solutions.

Include a [question with feedback](QUESTIONS.md) for each lesson in `questions.json`. These appear in the lesson and its unit review. Learners may skip them without affecting progress.

Write a [debugging workshop](DEBUGGING.md) for every unit. Run the failing and repaired programs with `python3 scripts/check_workbooks.py --debugging`.

## Publication

Register the course ID, title, icon, lesson count and English summary in catalog.json. The course ID must be a lowercase word and match the directory name. Run `make locales` and translate new French catalog entries. Run `python3 scripts/check_workbooks.py COURSE_ID` on the reviewed solution programs. Use `make test` to check lesson structure, case uniqueness, routes and download contents. After restarting the site, open the lab and try the unzipped kit.

The Go server builds each course once from its files. It keeps programs separate from the lesson JSON and serves each solution when requested. Browser and terminal checkers use the same gzip-compressed fixture bundle. The terminal checker prints a local progress code. This self-study mechanism is not proctoring or certification. Treat every file under kit/ as public.
