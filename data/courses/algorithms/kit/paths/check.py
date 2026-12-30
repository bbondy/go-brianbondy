"""Compare workshop searches with an exhaustive walk through simple paths."""

import argparse
from itertools import combinations
from pathlib import Path
from random import Random

from roads import parse, route


def cases():
    for name in ["hillside.txt", "tie.txt", "loop.txt", "pier.txt"]:
        yield name, Path(__file__).with_name(name).read_text(encoding="utf-8")
    yield "stay", "1 0 1 1"
    yield "empty", "4 0 2 3"
    yield "equal offers", "4 4 1 4\n1 3 0\n1 2 0\n2 4 1\n3 4 1"
    for seed in range(100):
        rng = Random(seed)
        n = rng.randint(2, 6)
        pairs = list(combinations(range(1, n + 1), 2))
        rng.shuffle(pairs)
        m = rng.randint(1, min(9, len(pairs)))
        rows = [f"{n} {m} {rng.randint(1, n)} {rng.randint(1, n)}"]
        for u, v in pairs[:m]:
            if rng.randrange(2):
                u, v = v, u
            rows.append(f"{u} {v} {rng.choice([0, 1, 2, 3, 99])}")
        yield f"seed {seed}", "\n".join(rows)


def enumerate_routes(neighbors, start):
    # A cycle costs at least zero and adds hops, so deleting it never hurts.
    by_stop = [[] for _ in neighbors]

    def visit(path, cost):
        u = path[-1]
        by_stop[u].append((path, cost))
        for v, minutes in neighbors[u]:
            if v not in path:
                visit(path + [v], cost + minutes)

    visit([start], 0)
    return by_stop


def verify(name, text, mode, search):
    graph, start, goal = parse(text)
    expected = enumerate_routes(graph, start)
    labels, parents = search([row[:] for row in graph], start)
    if len(labels) != len(graph) or len(parents) != len(graph):
        raise ValueError("Each list must have n + 1 entries.")
    if parents[start] is not None:
        raise ValueError("The start must stay parentless.")
    for stop, choices in enumerate(expected[1:], 1):
        path = route(parents, start, stop)
        if not choices:
            if path or labels[stop] is not None:
                raise ValueError(f"Stop {stop} is unreachable.")
            continue
        if mode == "bfs":
            wanted = min((p for p, _ in choices), key=lambda p: (len(p), p))
            value = len(wanted) - 1
            valid = [wanted]
        else:
            value = min(cost for _, cost in choices)
            valid = [p for p, cost in choices if cost == value]
            # These fixtures specifically test the workshop's two tie rules.
            if stop == goal and name == "tie.txt":
                valid = [[1, 3, 4]]
            if stop == goal and name == "equal offers":
                valid = [[1, 2, 4]]
        if labels[stop] != value or path not in valid:
            raise ValueError(
                f"Stop {stop} has label {labels[stop]} and path {path}. "
                f"Expected {value} with one of {valid}."
            )


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("mode", choices=["bfs", "dijkstra"])
    cli.add_argument("--answer", action="store_true", help="Test answer.py instead of starter.py")
    args = cli.parse_args()
    if args.answer:
        import answer as program
    else:
        import starter as program
    search = getattr(program, args.mode)
    for count, (name, text) in enumerate(cases(), 1):
        try:
            verify(name, text, args.mode, search)
        except (ValueError, NotImplementedError) as error:
            raise SystemExit(f"{name}\n{text.strip()}\n{error}") from error
    print(f"{count} maps passed for {args.mode}.")


if __name__ == "__main__":
    main()
