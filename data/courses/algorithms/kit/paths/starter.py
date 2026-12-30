"""Fill in the two searches. See README.md for their shared contract."""

from collections import deque
from heapq import heappop, heappush

from roads import run


def bfs(neighbors, start):
    labels = [None] * len(neighbors)
    parent = [None] * len(neighbors)
    labels[start] = 0
    queue = deque([start])
    # Visit every reachable stop. neighbors[u] holds sorted (v, minutes) pairs.
    # Record one parent per discovery. Return labels, parent.
    raise NotImplementedError("Complete bfs in starter.py.")


def dijkstra(neighbors, start):
    labels = [None] * len(neighbors)
    parent = [None] * len(neighbors)
    labels[start] = 0
    heap = [(0, start)]
    # Each heap entry offers (minutes, stop). Which ones can you ignore?
    # Save the parent of each improved stop. Return labels, parent.
    raise NotImplementedError("Complete dijkstra in starter.py.")


if __name__ == "__main__":
    run(bfs, dijkstra)
