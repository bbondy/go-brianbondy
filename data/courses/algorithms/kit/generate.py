"""Print a reproducible small timetable and a mix of planning queries."""
import argparse
from random import Random


def generate(seed):
    rng = Random(seed)
    base = rng.choice([0, 480, 1425])
    # Include two reachable alternatives and a connection at the exact minute.
    trips = [(1, 2, 2, 5), (2, 4, 5, 9), (1, 3, 4, 7), (3, 4, 8, 10)]
    for _ in range(8):
        start = rng.randint(0, 11)
        u, v = rng.sample(range(1, 5), 2)
        trips.append((u, v, start, start + rng.randint(1, 5)))
    rng.shuffle(trips)

    commands = [f"PLAN 1 4 {base}", f"BY 1 4 {base + 10}"]
    for _ in range(3):
        trip = rng.randint(1, len(trips))
        commands.append(f"CLOSE {trip}")
        for _ in range(4):
            u, v = rng.sample(range(1, 5), 2)
            commands.append(f"PLAN {u} {v} {base + rng.randint(0, 7)}")
            commands.append(f"BY {u} {v} {base + rng.randint(5, 16)}")
        commands.append(f"OPEN {trip}")
    yield f"4 {len(trips)} {len(commands)}"
    for u, v, start, end in trips:
        yield f"{u} {v} {start + base} {end + base}"
    yield from commands


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("seed", type=int)
    args = parser.parse_args()
    for row in generate(args.seed):
        print(row)
