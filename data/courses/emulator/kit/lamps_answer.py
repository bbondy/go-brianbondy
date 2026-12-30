"""One possible solution to the Lamp lock workshop."""
from collections import deque


def move(state, direction):
    column, lamps = state
    delta = {"L": -1, "R": 1}[direction]
    column = (column + delta) % 8
    return column, lamps ^ (128 >> column)


def solve(target):
    start = (0, 0)
    queue = deque([start])
    parent = {start: None}
    while queue:
        state = queue.popleft()
        if state[1] == target:
            route = []
            while state != start:
                state, direction = parent[state]
                route.append(direction)
            return "".join(reversed(route))
        for direction in "LR":
            child = move(state, direction)
            if child not in parent:
                parent[child] = (state, direction)
                queue.append(child)
    raise ValueError("unreachable target")
