"""Starting point for the final transit planner. Run with a lesson 40 input."""
import sys

from timetable import read_timetable


def arrivals(n, trips, active, source, ready, parent=None):
    """Lesson 37. Return one minute per stop, with slot 0 unused and None for unreachable."""
    times = [None] * (n + 1)
    times[source] = ready
    # trips is in scan order. Each ride has .id, .origin, .destination,
    # .depart and .arrive. Check active[ride.id] before using it.
    # In lesson 39 also record each improvement when parent is supplied.
    return times


def plan(n, trips, active, source, target, ready):
    """Return (arrival, trip_ids) or None."""
    if source == target:
        return ready, []
    # Lesson 39. Pass a fresh parent list to arrivals, then follow the
    # recorded rides back from the target if it was reached.
    return None


def by(n, trips, active, source, target, deadline):
    """Return the latest feasible start minute or None."""
    if source == target:
        return deadline
    # Read the same open trips in the reverse order (lesson 38).
    return None


def main():
    n, records, commands = read_timetable(sys.stdin)
    trips = sorted(records, key=lambda ride: (ride.depart, ride.id))
    active = [True] * (len(trips) + 1)
    for operation, args in commands:
        if operation in ("OPEN", "CLOSE"):
            active[args[0]] = operation == "OPEN"
        elif operation == "PLAN":
            journey = plan(n, trips, active, *args)
            if journey is None:
                print(-1)
            else:
                arrival, ids = journey
                print(arrival, len(ids), *ids)
        else:
            latest = by(n, trips, active, *args)
            print(-1 if latest is None else latest)


if __name__ == "__main__":
    main()
