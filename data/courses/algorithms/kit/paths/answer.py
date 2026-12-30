"""One implementation of each Pathfinder search."""

from collections import deque
from heapq import heappop, heappush

from roads import run


def bfs(neighbors, start):
    labels = [None] * len(neighbors)
    parent = [None] * len(neighbors)
    labels[start] = 0
    queue = deque([start])
    while queue:
        u = queue.popleft()
        for v, _ in neighbors[u]:
            if labels[v] is not None:
                continue
            labels[v] = labels[u] + 1
            parent[v] = u
            queue.append(v)
    return labels, parent


def dijkstra(neighbors, start):
    labels = [None] * len(neighbors)
    parent = [None] * len(neighbors)
    labels[start] = 0
    heap = [(0, start)]
    while heap:
        cost, u = heappop(heap)
        if cost != labels[u]:
            continue
        for v, minutes in neighbors[u]:
            offer = cost + minutes
            if labels[v] is None or offer < labels[v]:
                labels[v] = offer
                parent[v] = u
                heappush(heap, (offer, v))
    return labels, parent


if __name__ == "__main__":
    run(bfs, dijkstra)
