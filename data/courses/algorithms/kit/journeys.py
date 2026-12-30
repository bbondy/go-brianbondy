"""Supplied types, parser and output for the optional route choices project."""
from typing import NamedTuple, Optional

from timetable import Ride


class Request(NamedTuple):
    stops: int
    source: int
    goal: int
    ready: int
    change: int
    rides: list[Ride]


class Label(NamedTuple):
    count: int
    minute: int
    last: int
    previous: Optional["Label"]

    def ids(self):
        path = []
        label = self
        while label.previous is not None:
            path.append(label.last)
            label = label.previous
        return path[::-1]

    def key(self):
        # A stop's earliest arrival wins within one layer.
        return self.minute, self.last


def read(stream):
    stops, size, source, goal, ready, change = map(int, stream.readline().split())
    rides = [Ride(*map(int, stream.readline().split())) for _ in range(size)]
    return Request(stops, source, goal, ready, change, rides)


def format_choices(options):
    lines = [str(len(options))]
    for label in options:
        lines.append(" ".join(map(str, [label.count, label.minute, *label.ids()])))
    return "\n".join(lines)
