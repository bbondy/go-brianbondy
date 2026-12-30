"""Input and route display shared by the Pathfinder workshop programs."""

import argparse
import sys


def parse(text):
    """Return sorted adjacency lists and the start and goal IDs."""
    rows = text.strip().splitlines()
    if not rows:
        raise ValueError("The first line needs n m start goal.")

    def read(index, size):
        tokens = rows[index].split()
        if len(tokens) != size or any(not (s.isascii() and s.isdecimal()) for s in tokens):
            raise ValueError(f"Line {index + 1} needs {size} nonnegative integers.")
        return map(int, tokens)

    n, m, start, goal = read(0, 4)
    if not (1 <= n <= 6 and 1 <= start <= n and 1 <= goal <= n):
        raise ValueError("Use 1 through 6 stops and valid IDs.")
    if m > 9 or len(rows) != m + 1:
        raise ValueError("Use the declared number of arrows, at most nine.")
    neighbors = [[] for _ in range(n + 1)]
    pairs = set()
    for index in range(1, m + 1):
        u, v, minutes = read(index, 3)
        if not (1 <= u <= n and 1 <= v <= n and u != v and minutes <= 99):
            raise ValueError(f"Check the stops and minutes on line {index + 1}.")
        pair = (min(u, v), max(u, v))
        if pair in pairs:
            raise ValueError(f"Repeated pair on line {index + 1}.")
        pairs.add(pair)
        neighbors[u].append((v, minutes))
    for row in neighbors:
        row.sort()
    return neighbors, start, goal


def route(parent, start, goal):
    """Return the forward sequence, catching cycles in unfinished solutions."""
    trail = [goal]
    while trail[-1] != start:
        previous = parent[trail[-1]]
        if previous is None:
            if len(trail) == 1:
                return []
            raise ValueError("A parent chain stops before reaching the origin.")
        if previous in trail:
            raise ValueError(f"Cycle in the parent chain at stop {previous}.")
        if not 1 <= previous < len(parent):
            raise ValueError(f"Invalid parent ID {previous}.")
        trail.append(previous)
    return trail[::-1]


def run(bfs, dijkstra):
    cli = argparse.ArgumentParser(description="Read a Pathfinder map from standard input.")
    cli.add_argument("mode", choices=["bfs", "dijkstra"])
    mode = cli.parse_args().mode
    try:
        neighbors, start, goal = parse(sys.stdin.read())
        search = bfs if mode == "bfs" else dijkstra
        labels, parent = search(neighbors, start)
        path = route(parent, start, goal)
        print("Labels", *("-" if x is None else x for x in labels[1:]))
        if not path:
            print("Unreachable")
            return
        minutes = sum(dict(neighbors[u])[v] for u, v in zip(path, path[1:]))
        print("Path", *path)
        print("Rides", len(path) - 1)
        print("Minutes", minutes)
    except (ValueError, NotImplementedError) as error:
        cli.error(str(error))
