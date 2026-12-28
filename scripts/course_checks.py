"""Build the public offline check data from extracted CCC and Token Lab kits.

Extract static/courses/lab/kit.zip and install the Token Lab requirements. Then run:
    python scripts/course_checks.py path/to/ccc path/to/token-lab

The test inputs have to travel with the offline runner. Only publish hashes of
CCC answers, never the instructor key, source solutions or original archive.
"""
import ast
import gzip
import hashlib
import json
import runpy
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "static/courses"


def compact(value):
    return json.dumps(value, separators=(",", ":"), default=lambda x: x.tolist())


def digest(text):
    return hashlib.sha256(text.encode()).hexdigest()


def write(name, problems):
    for number, problem in problems.items():
        # Portable progress marker for self-study. It is not an authentication token.
        code = digest(compact(problem))[:12]
        problem["code"] = f"{name}-{number:02}-{code}"
    data = compact(problems).encode()
    (ROOT / name / "checks.gz").write_bytes(gzip.compress(data, mtime=0))


def competition(folder):
    lessons = json.loads((folder / "student/course.json").read_text())["lessons"]
    tests = json.loads((folder / "private/tests.json").read_text())
    problems = {}
    for lesson in lessons:
        problems[lesson["number"]] = {
            "version": "3.0",
            "points": [m["points"] for m in lesson["marks"]],
            "cases": [
                {"input": t["input"], "hash": digest(t["expected"]), "group": t["group"]}
                for t in tests[lesson["id"]]
            ],
        }
    write("ccc", problems)


def lab(folder):
    # Use the supplied Python grader's deterministic cases before its CLI loop.
    # Only run this import with a trusted copy of the kit.
    starter = folder.resolve() / "starter"
    sys.path.insert(0, str(starter))
    namespace = runpy.run_path(str(starter / "grade.py"))
    functions = {
        f.name: (ast.unparse(f.args), ast.get_docstring(f))
        for f in ast.parse((starter / "tasks.py").read_text()).body
        if isinstance(f, ast.FunctionDef)
    }
    problems = {}
    for unit in json.loads((folder / "course.json").read_text()):
        for lesson in unit["items"]:
            if not lesson.get("task"):
                continue
            name, cases = namespace["cases"][lesson["task"] - 1]
            args, description = functions[name]
            problems[lesson["n"]] = {
                "signature": f"{name}({args})",
                "description": description,
                "cases": [{"input": compact(args), "expected": expected}
                          for args, expected in cases],
            }
    write("lab", problems)


if __name__ == "__main__":
    competition(Path(sys.argv[1]))
    lab(Path(sys.argv[2]))
