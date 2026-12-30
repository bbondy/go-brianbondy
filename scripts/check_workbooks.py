"""Run the project workbooks' reference programs against samples and tests.

Run only on reviewed course sources. This executes repository code locally.
The public site only compares text and never runs a learner's native programs.
"""
import argparse
import json
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from functools import partial
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "data/courses"
CATALOG = json.loads((ROOT / "catalog.json").read_text(encoding="utf-8"))
PROJECTS = {c["id"]: c for c in CATALOG if c["id"] not in ("ccc", "lab")}


def prepare(slug, file, code, cpp=False):
    if cpp or slug == "renderer":
        source = file.with_suffix(".cpp")
        source.write_text(code + "\n", encoding="utf-8")
        subprocess.run(["c++", "-std=c++17", "-O2", "-Wall", "-Wextra", "-pedantic",
                        str(source), "-o", str(file)], check=True)
        return [str(file)]
    command = command_for(slug, file)
    Path(command[-1]).write_text(code + "\n", encoding="utf-8")
    return command


def command_for(slug, file):
    if slug == "arcade":
        return ["node", str(file.with_suffix(".js"))]
    if slug == "assembly":
        return [sys.executable, str(ROOT / "assembly/kit/runner.py"), str(file.with_suffix(".s"))]
    return [sys.executable, str(file.with_suffix(".py"))]


def check_lesson(path, cpp=False):
    lesson = json.loads(path.read_text(encoding="utf-8"))
    slug = path.parents[1].name
    sample = lesson["sample"]
    cases = [(sample["input"], sample["output"]), *lesson["cases"]]
    count = 0
    with tempfile.TemporaryDirectory() as workspace:
        solutions = lesson["solutions"]
        if cpp:
            companion = json.loads((ROOT / slug / "cpp" / path.name).read_text(encoding="utf-8"))
            prepare(slug, Path(workspace) / "starter", companion["starter"], cpp=True)
            demo = prepare(slug, Path(workspace) / "example", companion["code"], cpp=True)
            actual = subprocess.check_output(demo, cwd=workspace, input=b"", timeout=10)
            expected = companion["output"].encode()
            if actual.replace(b"\r\n", b"\n") not in (expected, expected + b"\n"):
                raise RuntimeError(f"{path} example: expected {expected!r}, got {actual!r}")
            solutions = [companion["solution"]]
            count += 1
        for solution in solutions:
            command = prepare(slug, Path(workspace) / "solution", solution["code"], cpp)
            for number, (given, expected) in enumerate(cases):
                label = f'{slug}/{path.stem} {solution["title"]}, case {number or "sample"}'
                try:
                    run = subprocess.run(command, cwd=workspace, input=(given + "\n").encode(),
                                         capture_output=True, timeout=10)
                except subprocess.TimeoutExpired as exc:
                    raise RuntimeError(f"{label} timed out") from exc
                actual = run.stdout.replace(b"\r\n", b"\n")
                if run.returncode or actual not in (expected.encode(), (expected + "\n").encode()):
                    raise RuntimeError(f"{label}\nInput: {given[:400]!r}\n"
                                       f"Expected: {expected[:400]!r}\nGot: {actual[:400]!r}\n"
                                       f"{run.stderr.decode(errors='replace')[:600]}")
                count += 1
    return len(solutions) + int(cpp), count


def check_workshop(args):
    slug, workshop = args
    with tempfile.TemporaryDirectory() as workspace:
        for code, result in [("broken", "actual"), ("fixed", "expected")]:
            command = prepare(slug, Path(workspace) / code, workshop[code])
            run = subprocess.run(command, cwd=workspace, input=b"", capture_output=True, timeout=10)
            actual = run.stdout.replace(b"\r\n", b"\n")
            expected = workshop[result].encode()
            if run.returncode or actual not in (expected, expected + b"\n"):
                raise RuntimeError(f"{slug} {workshop['title']} ({code}): expected {expected!r}, "
                                   f"got {actual!r}, stderr: {run.stderr[:500]!r}")
    return 2


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("courses", nargs="*", help="Course IDs. Default: all project workbooks.")
    parser.add_argument("--jobs", type=int, default=3, help="Concurrent lessons")
    parser.add_argument("--cpp", action="store_true", help="Check the C++17 companions only")
    select = parser.add_mutually_exclusive_group()
    select.add_argument("--lesson", type=int, help="Check only this lesson number")
    select.add_argument("--debugging", action="store_true", help="Check unit debugging workshops only")
    args = parser.parse_args()
    if args.cpp and args.debugging:
        parser.error("Use --cpp for companion lessons or --debugging for workshops")
    total = [0, 0, 0]
    with ThreadPoolExecutor(max_workers=args.jobs) as pool:
        for slug in args.courses or PROJECTS:
            if slug not in PROJECTS:
                parser.error("Choose one of " + ", ".join(PROJECTS))
            if args.cpp and not PROJECTS[slug].get("cpp"):
                if args.courses:
                    parser.error(f"{slug} has no C++17 companion")
                continue
            if args.debugging:
                workshops = json.loads((ROOT / slug / "debugging.json").read_text(encoding="utf-8"))
                runs = sum(pool.map(check_workshop, [(slug, w) for w in workshops]))
                print(f"{slug}: {len(workshops)} workshops, {runs} passed", flush=True)
                total[0] += len(workshops)
                total[2] += runs
                continue
            numbers = [args.lesson] if args.lesson else range(1, PROJECTS[slug]["lessons"] + 1)
            files = [ROOT / slug / "lessons" / f"{n:02d}.json" for n in numbers]
            programs, runs = map(sum, zip(*pool.map(partial(check_lesson, cpp=args.cpp), files)))
            print(f"{slug}: {len(files)} lessons, {programs} programs, {runs} passed", flush=True)
            total = [total[0] + len(files), total[1] + programs, total[2] + runs]
    if args.debugging:
        print(f"All passed. {total[0]} workshops, {total[2]} runs.")
    else:
        print("All passed. {} lessons, {} programs, {} runs.".format(*total))


if __name__ == "__main__":
    main()
