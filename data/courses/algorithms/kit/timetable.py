"""Read plain-text lesson 40 data. Trip IDs use the original row order."""
from typing import NamedTuple


class Ride(NamedTuple):
    id: int
    origin: int
    destination: int
    depart: int
    arrive: int


def _stop(value, n):
    if not 1 <= value <= n:
        raise ValueError(f"Stop {value} must be between 1 and {n}.")


def _minute(value):
    if not 0 <= value <= 10**9:
        raise ValueError(f"Minute {value} is outside the timetable.")


def read_timetable(stream):
    """Return stop count, original rides and (operation, arguments) records."""
    n, m, q = map(int, stream.readline().split())
    if not (1 <= n <= 5000 and 0 <= m <= 20000 and 1 <= q <= 200):
        raise ValueError("Expected 1–5000 stops, 0–20000 trips and 1–200 commands.")

    rides = []
    for number in range(1, m + 1):
        u, v, depart, arrive = map(int, stream.readline().split())
        _stop(u, n)
        _stop(v, n)
        _minute(depart)
        _minute(arrive)
        if depart >= arrive:
            raise ValueError(f"Trip {number} must have a positive duration.")
        rides.append(Ride(number, u, v, depart, arrive))

    commands = []
    for number in range(1, q + 1):
        op, *fields = stream.readline().split()
        args = tuple(map(int, fields))
        if op in ("PLAN", "BY") and len(args) == 3:
            u, v, minute = args
            _stop(u, n)
            _stop(v, n)
            _minute(minute)
        elif op in ("CLOSE", "OPEN") and len(args) == 1:
            if not 1 <= args[0] <= m:
                raise ValueError(f"Unknown trip ID in command {number}.")
        else:
            raise ValueError(f"Invalid command {number}.")
        commands.append((op, args))

    if not any(op in ("PLAN", "BY") for op, _ in commands):
        raise ValueError("Include at least one PLAN or BY.")
    return n, rides, commands
