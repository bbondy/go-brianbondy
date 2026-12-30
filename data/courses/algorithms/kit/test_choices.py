"""Check a Python starter or a command you trust. Uses exhaustive search on tiny inputs."""
import argparse
from io import StringIO
from pathlib import Path
import random
import subprocess

from journeys import Label, format_choices, read
from timetable import Ride


def enumerate_paths(request):
    # Keep every feasible prefix, even slow ones. The last boarding time
    # strictly increases, so no ride can occur twice.
    routes = []

    def visit(stop, path):
        if stop == request.goal:
            routes.append(path)
            return
        ready = path[-1].arrive + request.change if path else request.ready
        for ride in request.rides:
            if ride.origin == stop and ride.depart >= ready:
                visit(ride.destination, path + [ride])

    visit(request.source, [])

    def arrival(path):
        return path[-1].arrive if path else request.ready

    def tie(path):
        return tuple((ride.arrive, ride.id) for ride in reversed(path))

    result = []
    for path in sorted(routes, key=lambda p: (len(p), tie(p))):
        if not result or arrival(path) < result[-1].minute:
            label = Label(0, request.ready, 0, None)
            for ride in path:
                label = Label(label.count + 1, ride.arrive, ride.id, label)
            result.append(label)
    return result


def random_case(seed):
    rng = random.Random(seed)
    n = rng.randint(2, 6)
    source = 1
    goal = n if seed % 19 else 1
    ready, change = rng.randrange(4), rng.randrange(4)
    rows = []
    # A chain with some tight connections. Other rides can give alternatives.
    clock = ready
    for stop in range(1, n):
        departure = max(0, clock + rng.choice([-1, 0, 0, 1]))
        arrival = departure + rng.randint(1, 4)
        rows.append((stop, stop + 1, departure, arrival))
        clock = arrival + change
    rows.append((1, n, ready, max(ready + 1, clock + rng.randint(-4, 8))))
    for _ in range(rng.randint(1, 7)):
        start, end = rng.sample(range(1, n + 1), 2)
        departure = rng.randrange(clock + 1)
        rows.append((start, end, departure, departure + rng.randint(1, 6)))
    if seed % 5 == 0:
        rows.append(rng.choice(rows))
    rng.shuffle(rows)
    ids = rng.sample(range(1, 1000), len(rows))
    header = f"{n} {len(rows)} {source} {goal} {ready} {change}"
    return "\n".join([header, *(" ".join(map(str, (i, *r))) for i, r in zip(ids, rows))])


def samples():
    toy = Path(__file__).with_name("choices.txt").read_text().strip()
    for buffer in range(4):
        yield f"transfer time {buffer}", toy.replace("480 0\n", f"480 {buffer}\n", 1)
    yield "stay put", "1 0 1 1 0 5"
    yield "no service", "2 0 1 2 7 0"
    yield "arrival tie", "3 3 1 3 0 0\n21 1 2 0 4\n1 2 3 4 5\n9 1 3 2 5"
    yield "parallel rides", "2 2 1 2 0 0\n14 1 2 1 3\n7 1 2 2 3"
    yield "same last ride, tied prefixes", (
        "3 3 1 3 0 0\n9 1 2 1 4\n2 1 2 3 4\n8 2 3 4 9"
    )
    yield "last ID before first ID", (
        "4 4 1 4 0 0\n1 1 2 0 2\n9 2 4 2 8\n7 1 3 0 3\n4 3 4 3 8"
    )
    yield "previous arrival", "3 3 1 3 0 1\n4 1 2 0 3\n8 1 2 0 2\n7 2 3 4 9"
    yield "just missed", "3 2 1 3 0 1\n1 1 2 0 2\n3 2 3 2 6"
    yield "cycle", "3 3 1 3 0 0\n1 1 2 0 1\n2 2 1 1 2\n3 1 3 2 3"
    yield "late night", "3 2 2 1 1435 3\n6 3 1 1446 1470\n4 2 3 1436 1443"


def check_basics(program):
    a = Label(1, 40, 5, None)
    b = Label(2, 40, 3, None)
    c = Label(2, 35, 7, None)
    d = Label(2, 40, 9, None)
    e = Label(1, 30, 12, None)
    assert program.dominates(a, b), "Same arrival with fewer rides"
    assert not program.dominates(b, a), "Extra rides with no time saved"
    assert program.dominates(c, b), "Faster, same ride count"
    assert not program.dominates(b, c), "Later arrival with the same ride count"
    assert program.dominates(e, b), "Earlier arrival and fewer rides"
    assert not program.dominates(b, e), "Later arrival and more rides"
    assert not program.dominates(a, c) and not program.dominates(c, a), "Trade-off"
    assert not program.dominates(b, d) and not program.dominates(d, b), "Equal objectives"
    print("Stage 1 passed. Compare arrival and ride count.")
    ride = Ride(7, 2, 3, 44, 49)
    assert program.extend(None, ride, 0) is None, "No route to the origin"
    assert program.extend(a, ride, 5) is None, "Missed the transfer"
    start = Label(0, 44, 0, None)
    assert program.extend(start, ride, 5) == Label(1, 49, 7, start), "First boarding"
    assert program.extend(a, ride, 4) == Label(2, 49, 7, a), "Exact transfer"
    print("Stage 2 passed. Extend a journey.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--answer", action="store_true", help="test both worked approaches")
    parser.add_argument("--seeds", type=int, default=30, help="number of additional tiny maps")
    parser.add_argument("command", nargs=argparse.REMAINDER, help="-- followed by your run command")
    args = parser.parse_args()
    command = args.command
    if command and command[0] == "--":
        command = command[1:]
        if not command:
            parser.error("Supply a command after --")
    if args.seeds < 0 or (args.answer and command):
        parser.error("Use a nonnegative seed count and choose either a command or --answer")
    if not command:
        if args.answer:
            import choices_answer as program
        else:
            import choices as program
        check_basics(program)
    examples = list(samples())
    for index in range(len(examples) + args.seeds):
        if index < len(examples):
            name, data = examples[index]
        else:
            seed = index - len(examples)
            name, data = f"seed {seed}", random_case(seed)
        request = read(StringIO(data))
        expected = format_choices(enumerate_paths(request))
        if command:
            try:
                run = subprocess.run(command, input=data + "\n", capture_output=True,
                                     text=True, timeout=5, check=True)
            except (subprocess.SubprocessError, OSError) as error:
                raise SystemExit(f"Could not run case {name}. {error}") from error
            answers = [run.stdout.removesuffix("\n")]
        else:
            answers = [format_choices(program.choices(request))]
            if args.answer:
                answers.append(format_choices(program.sweep(request)))
        for actual in answers:
            if actual != expected:
                raise SystemExit(f"Case {name}\n{data}\nExpected\n{expected}\nReceived\n{actual}")
    print(f"Passed {len(examples) + args.seeds} journey checks.")


if __name__ == "__main__":
    main()
