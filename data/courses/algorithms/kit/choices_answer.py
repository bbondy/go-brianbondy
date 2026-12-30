"""Two approaches to CHOICES.md. The default uses layers. Try --events too."""
import argparse
import sys

from journeys import Label, format_choices, read


def dominates(a, b):
    no_worse = a.count <= b.count and a.minute <= b.minute
    return no_worse and (a.count < b.count or a.minute < b.minute)


def extend(previous, ride, change):
    if previous is None:
        return None
    buffer = change if previous.count else 0
    if previous.minute + buffer > ride.depart:
        return None
    return Label(previous.count + 1, ride.arrive, ride.id, previous)


def choices(request):
    start = Label(0, request.ready, 0, None)
    if request.source == request.goal:
        return [start]
    layer = {request.source: start}
    best = []
    for _ in range(request.stops - 1):
        following = {}
        for ride in request.rides:
            candidate = extend(layer.get(ride.origin), ride, request.change)
            if candidate is None:
                continue
            old = following.get(ride.destination)
            if old is None or candidate.key() < old.key():
                following[ride.destination] = candidate
        if not following:
            break
        layer = following
        option = layer.get(request.goal)
        if option and (not best or option.minute < best[-1].minute):
            best.append(option)
    return best


def sweep(request):
    # A meeting at minute t must see arrivals that become eligible at t.
    # Arrival events always precede departure events at the same time.
    events = []
    for ride in request.rides:
        events.append((ride.depart, 1, ride.id, ride))
        events.append((ride.arrive + request.change, 0, ride.id, ride))
    eligible = {request.source: Label(0, request.ready, 0, None)}
    pending = {}
    answers = []
    if request.source == request.goal:
        return [eligible[request.source]]
    for minute, leaving, _, ride in sorted(events):
        if minute < request.ready:
            continue
        if leaving:
            # Only the smallest eligible ride count can improve this trip.
            origin = eligible.get(ride.origin)
            if origin:
                pending[ride.id] = Label(origin.count + 1, ride.arrive, ride.id, origin)
            continue

        candidate = pending.pop(ride.id, None)
        if candidate is None:
            continue
        stop = ride.destination
        old = eligible.get(stop)
        if old and old.count <= candidate.count:
            continue
        # At equal arrival and count, the first event has the smallest ID.
        eligible[stop] = candidate
        if stop == request.goal:
            if answers and answers[-1].minute == candidate.minute:
                answers.pop()
            answers.append(candidate)
    return answers[::-1]


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--events", action="store_true")
    args = parser.parse_args()
    method = sweep if args.events else choices
    print(format_choices(method(read(sys.stdin))))
