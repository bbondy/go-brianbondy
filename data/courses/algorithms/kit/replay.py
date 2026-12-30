"""Read a planner transcript. Inspect each leg and check small maps exhaustively."""
import argparse
from pathlib import Path

from oracle import answers
from timetable import read_timetable


def clock(t):
    day, minute = divmod(t, 1440)
    hour, minute = divmod(minute, 60)
    prefix = f"day {day} " if day else ""
    return f"{prefix}{hour:02d}:{minute:02d}"


def inspect_plan(line, records, closed, start, goal, ready):
    if line == "-1":
        print("  No journey reported.")
        return
    arrival, count, *ids = map(int, line.split())
    if count != len(ids):
        raise ValueError("The printed ride count differs from the list of IDs.")
    stop, time = start, ready
    waiting = riding = 0
    for trip_id in ids:
        if not 1 <= trip_id <= len(records):
            raise ValueError(f"No such trip as {trip_id}.")
        if trip_id in closed:
            raise ValueError(f"Trip {trip_id} is closed.")
        ride = records[trip_id - 1]
        if ride.origin != stop:
            raise ValueError(f"Trip {trip_id} requires stop {ride.origin}. You are at stop {stop}.")
        if time > ride.depart:
            raise ValueError(f"Trip {trip_id} left {time - ride.depart} minutes too early.")
        print(f"  Wait {ride.depart - time} min. Trip {trip_id} "
              f"from {stop} at {clock(ride.depart)} "
              f"to {ride.destination} at {clock(ride.arrive)}.")
        waiting += ride.depart - time
        riding += ride.arrive - ride.depart
        stop, time = ride.destination, ride.arrive
    if stop != goal or time != arrival:
        raise ValueError(f"Replayed list ends at stop {stop} at minute {time}.")
    if start == goal and count:
        raise ValueError("A same-stop query needs the empty itinerary.")
    print(f"  Arrive at {clock(time)}. {waiting} min waiting, {riding} min riding.")


def replay(records, commands, lines):
    expected = list(answers(records, commands)) if len(records) <= 12 else None
    requested = sum(op in ("PLAN", "BY") for op, _ in commands)
    if len(lines) != requested:
        raise ValueError(f"Expected {requested} answer lines, received {len(lines)}.")
    closed = set()
    i = 0
    for op, args in commands:
        if op == "CLOSE":
            closed.add(args[0])
        elif op == "OPEN":
            closed.discard(args[0])
        else:
            print(f"Answer {i + 1}", op, *args)
            line = lines[i]
            if op == "PLAN":
                inspect_plan(line, records, closed, *args)
            else:
                latest = int(line)
                if latest < -1 or latest > args[2]:
                    raise ValueError("Expected -1 or a start no later than the deadline.")
                if args[0] == args[1] and latest != args[2]:
                    raise ValueError("The target is already reached. Use the deadline.")
                print("  No journey reported." if latest == -1
                      else f"  Reported latest start is {clock(latest)}.")
            if expected is not None and line != expected[i]:
                raise ValueError(f"Answer {i + 1} should be {expected[i]!r}.")
            i += 1
    if expected is not None:
        print(f"All {i} answers match exhaustive search.")
    else:
        print("More than 12 trips. Only reported PLAN itineraries were replayed.")
        print("Optimality, missing journeys and BY feasibility remain unchecked.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    try:
        with args.input.open(encoding="utf-8") as source:
            _, records, commands = read_timetable(source)
        replay(records, commands, args.output.read_text(encoding="utf-8").splitlines())
    except (ValueError, OSError) as error:
        parser.error(str(error))


if __name__ == "__main__":
    main()
