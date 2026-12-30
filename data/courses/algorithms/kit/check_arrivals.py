"""Check the lesson 37 helper independently of route reconstruction."""
from pathlib import Path

from planner import arrivals
from timetable import read_timetable


def main():
    with Path(__file__).with_name("morning.txt").open(encoding="utf-8") as stream:
        n, records, _ = read_timetable(stream)
    trips = sorted(records, key=lambda ride: (ride.depart, ride.id))
    checks = [
        ("All trips open", 485, [], [485, 505, 512, 520, 527]),
        ("Express closed", 485, [2], [485, 510, None, 530, 550]),
        ("Last departure missed", 496, [], [496, None, None, None, None]),
        ("Exact departure", 495, [], [495, 505, 512, 520, 527]),
    ]
    for name, ready, closed, expected in checks:
        active = [True] * (len(records) + 1)
        for trip_id in closed:
            active[trip_id] = False
        times = arrivals(n, trips, active, 1, ready)
        if not isinstance(times, list) or len(times) != n + 1:
            raise SystemExit(f"{name}. Return a list of {n + 1} entries with slot 0 unused.")
        for stop, minute in enumerate(expected, 1):
            if times[stop] != minute:
                raise SystemExit(
                    f"{name}, ready at {ready}. Stop {stop} should have "
                    f"{minute}, received {times[stop]}."
                )
        print(f"{name} passed.", *times[1:])


if __name__ == "__main__":
    main()
