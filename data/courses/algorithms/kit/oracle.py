"""Independent exhaustive journey search for tiny networks of at most 12 rides."""
import argparse
import sys

from timetable import read_timetable


def journeys(outgoing, start, goal, ready, path=()):
    """Enumerate all boardable sequences ending at the first visit to goal.

    Every additional ride must have a later departure. Even if a stop repeats,
    a trip cannot repeat. A return to the goal after reaching it cannot help.
    """
    if start == goal:
        yield path
        return
    for ride in outgoing.get(start, ()):
        if ride.depart >= ready:
            yield from journeys(
                outgoing, ride.destination, goal, ride.arrive, path + (ride,)
            )


def preference(path):
    """Minimize arrival, then earliest scanned last ride, then its best prefix."""
    return tuple((trip.arrive, trip.depart, trip.id) for trip in reversed(path))


def answers(records, commands):
    if len(records) > 12:
        raise ValueError("The exhaustive check allows at most 12 trips.")
    enabled = {ride.id: ride for ride in records}
    for operation, args in commands:
        if operation == "CLOSE":
            enabled.pop(args[0], None)
            continue
        if operation == "OPEN":
            enabled[args[0]] = records[args[0] - 1]
            continue

        source, target, minute = args
        outgoing = {}
        for ride in enabled.values():
            outgoing.setdefault(ride.origin, []).append(ride)
        if operation == "PLAN":
            routes = journeys(outgoing, source, target, minute)
            winner = min(routes, key=preference, default=None)
            if winner is None:
                yield "-1"
            elif not winner:
                yield f"{minute} 0"
            else:
                ids = " ".join(str(ride.id) for ride in winner)
                yield f"{winner[-1].arrive} {len(winner)} {ids}"
        elif source == target:
            yield str(minute)
        else:
            starts = (
                route[0].depart
                for route in journeys(outgoing, source, target, 0)
                if route[-1].arrive <= minute
            )
            yield str(max(starts, default=-1))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", nargs="?", type=argparse.FileType("r"), default=sys.stdin)
    args = parser.parse_args()
    try:
        _, rides, commands = read_timetable(args.input)
        for answer in answers(rides, commands):
            print(answer)
    except ValueError as error:
        parser.error(str(error))


if __name__ == "__main__":
    main()
