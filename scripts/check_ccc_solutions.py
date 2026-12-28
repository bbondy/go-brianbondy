"""Compile the workbook's own C++17 solutions and run the public CCC checks."""
import gzip
import json
import runpy
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CCC = ROOT / "static/courses/ccc"


def main():
    # Evaluate the same String.raw literals shown by the workbook, including
    # all C++ escapes, without requiring a Node package or a browser.
    module = (CCC / "solutions.js").read_text(encoding="utf-8")
    solutions = json.loads(subprocess.check_output(
        ["node", "--input-type=module"],
        input=(module + "\nconsole.log(JSON.stringify(solutions));").encode(),
    ))
    course = (CCC / "course.js").read_text(encoding="utf-8")
    lessons = json.loads(course.split("=", 1)[1].strip().rstrip(";"))["lessons"]
    tests = json.loads(gzip.decompress((CCC / "checks.gz").read_bytes()))
    check = runpy.run_path(str(ROOT / "data/courses/check.py"))["check"]
    if set(solutions) != set(tests) or len(lessons) != len(tests):
        raise ValueError("Solution and checker lesson numbers must match")

    programs = cases = 0
    with tempfile.TemporaryDirectory() as tmp:
        source = Path(tmp) / "solution.cpp"
        program = Path(tmp) / "solution"
        for lesson in lessons:
            key = str(lesson["number"])
            sample = lesson["sample"]
            if len(solutions[key]) not in (1, 2):
                raise ValueError(f"Expected one or two solutions for lesson {key}")
            for answer in solutions[key]:
                label = f'{key} · {answer["title"]}'
                print(label, flush=True)
                source.write_text(answer["code"] + "\n", encoding="utf-8")
                subprocess.run(["c++", "-std=c++17", "-O2", "-Wall", "-Wextra",
                                "-pedantic", str(source), "-o", str(program)], check=True)
                command = [str(program)]
                output = subprocess.check_output(
                    command, input=sample["input"] + "\n", text=True, timeout=10
                )
                if output not in (sample["output"], sample["output"] + "\n"):
                    raise ValueError(f"{label} failed the sample")
                for index, case in enumerate(tests[key]["cases"], 1):
                    error = check(case, command)
                    if error:
                        raise ValueError(f"{label}, case {index}: {error}")
                    cases += 1
                programs += 1
    print(f"Passed {programs} programs with their samples and {cases} checker cases.")


if __name__ == "__main__":
    main()
