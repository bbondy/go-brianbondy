"""Seeded practice for the transit workbook. Requires only Python 3.9+.

Each case is small enough to trace by hand. The answers deliberately use
simple scans, explicit histories or exhaustive searches where possible.
These reference methods are intended for the sizes generated here.
"""
from functools import lru_cache
from itertools import combinations, permutations
from math import inf
from random import Random


def _lines(*rows):
    """One row per argument. A tuple or list supplies space-separated fields."""
    def format_row(row):
        if isinstance(row, (tuple, list)):
            return " ".join(map(str, row))
        return str(row)

    return "\n".join(map(format_row, rows))


def _length(rng):
    return rng.choice([1, 2]) if rng.randrange(12) == 0 else rng.randint(7, 16)


# Unit 1. Passenger counts and searches.

def _peak(rng):
    n = _length(rng)
    events = []
    loads = []
    load = 0
    for i in range(n):
        off = rng.randint(0, min(load, 12))
        on = rng.randint(0, 12)
        # Mix empty stops, unchanged loads and complete passenger turnover.
        if i == 0 and rng.randrange(3) == 0:
            on = 0
        elif rng.randrange(4) == 0:
            on = off
        elif rng.randrange(6) == 0:
            off = load
        events.append((off, on))
        load += on - off
        loads.append(load)
    high = max(loads)
    return _lines(n, *events), _lines((high, loads.index(high) + 1))


def _interval(rng, n):
    return tuple(sorted((rng.randint(1, n), rng.randint(1, n))))


def _ranges(rng):
    n = _length(rng)
    counts = [rng.choice([0, 1_000_000, rng.randrange(100)]) for _ in range(n)]
    queries = [(1, n), (1, 1), (n, n)]
    queries.extend(_interval(rng, n) for _ in range(rng.randint(2, 8)))
    rng.shuffle(queries)
    answers = [sum(counts[left - 1:right]) for left, right in queries]
    return _lines((n, len(queries)), counts, *queries), _lines(*answers)


def _minutes(rng, n):
    start = rng.choice([0, 480, 1435, 999_999_980, rng.randint(1, 5000)])
    return sorted(start + rng.randrange(20) for _ in range(n))


def _rush(rng):
    times = _minutes(rng, _length(rng))
    width = rng.choice([1, rng.randint(2, 15), rng.randint(2, 15), 1_000_000_000])
    # Put a tap exactly at the excluded end of a window.
    if width <= 15 and rng.randrange(2):
        start = times[0] - times[0] % 20
        times.extend([start, start, start + width])
        times.sort()
    if len(times) == 8:
        times.append(times[-1])
    counts = [sum(s <= t < s + width for t in times) for s in times]
    peak = max(counts)
    return _lines((len(times), width), times), _lines((peak, times[counts.index(peak)]))


def _departure(rng):
    times = _minutes(rng, _length(rng))
    queries = [0, times[-1], times[-1] + 1, rng.choice(times)]
    queries.extend(rng.randint(times[0], times[-1] + 1) for _ in range(3))
    rng.shuffle(queries)
    answers = []
    for ready in queries:
        eligible = [i for i, t in enumerate(times, 1) if t >= ready]
        answers.append(eligible[0] if eligible else -1)
    return _lines((len(times), len(queries)), times, *queries), _lines(*answers)


def _board(rng):
    times = _minutes(rng, _length(rng))
    lines = ["A", "AIR", "BAY", "B"]
    records = [(rng.choice(lines), t) for t in times]
    line, t = rng.choice(records)
    queries = [(line, t, t), (line, t, t + 1), ("MISSING", 0, 1_000_000_000)]
    for _ in range(5):
        left, right = sorted(rng.choices(times, k=2))
        queries.append((rng.choice(lines), left, right + rng.randrange(2)))
    rng.shuffle(queries)
    answers = [sum(name == key and a <= time < b for name, time in records)
               for key, a, b in queries]
    return _lines((len(records), len(queries)), *records, *queries), _lines(*answers)


# Unit 2. Dispatch containers.

def _buffer(rng):
    ops, live = [], []
    peak = 0
    for _ in range(rng.randint(10, 24)):
        if rng.randrange(5) < 3:
            vehicle = rng.randint(1, 19)
            ops.append(("ADD", vehicle))
            live.append(vehicle)
            peak = max(peak, len(live))
        else:
            ops.append("DROP")
            if live:
                live.pop()
    if rng.randrange(5) == 0:
        ops.extend(["DROP"] * len(live))
        live.clear()
    # Doublings copy 1 + 2 + ... + capacity / 2 old entries.
    capacity = 1
    while capacity < peak:
        capacity *= 2
    result = (len(live), capacity, capacity - 1, live[-1] if live else -1)
    return _lines(len(ops), *ops), _lines(result)


def _history(rng):
    start = rng.randint(0, 1_000_000)
    ops = ["UNDO", ("SHIFT", rng.randint(1, 90)), "UNDO", ("SHIFT", 0), "REDO"]
    for _ in range(rng.randint(6, 16)):
        change = rng.choice([rng.randint(-120, 120), -1_000_000, 1_000_000])
        ops.append(rng.choice(["UNDO", "REDO", ("SHIFT", change), ("SHIFT", -change)]))
    # Store every complete state of the current timeline and move a cursor.
    states, cursor, answers = [start], 0, []
    for op in ops:
        if op == "UNDO":
            cursor = max(cursor - 1, 0)
        elif op == "REDO":
            cursor = min(cursor + 1, len(states) - 1)
        else:
            states = states[:cursor + 1] + [states[cursor] + op[1]]
            cursor += 1
        answers.append(states[cursor])
    return _lines((start, len(ops)), *ops), _lines(*answers)


def _platform(rng):
    capacity = rng.randint(1, 5)
    queue, answers = [], []
    # Include an empty departure, a rejection and a slot reused after service.
    actions = ["GO"] + ["JOIN"] * (capacity + 1) + ["GO", "JOIN"]
    actions.extend(rng.choices(["GO", "JOIN"], k=rng.randint(5, 11)))
    ops = []
    for action in actions:
        if action == "GO":
            ops.append("GO")
            answers.append(queue.pop(0) if queue else "EMPTY")
        else:
            vehicle = rng.randint(1, 10)
            ops.append(("JOIN", vehicle))
            if len(queue) == capacity:
                answers.append("FULL")
            else:
                queue.append(vehicle)
                answers.append("OK")
    return _lines((capacity, len(ops)), *ops), _lines(*answers)


def _splice(rng):
    steps = rng.randint(9, 20)
    pool = range(1, steps + 1)
    order, ops = [], []
    for _ in range(steps):
        if order and rng.randrange(5) < 2:
            vehicle = rng.choice(order)
            order.remove(vehicle)
            ops.append(("REMOVE", vehicle))
        else:
            vehicle = rng.choice([x for x in pool if x not in order])
            at = rng.randint(0, len(order))
            ops.append(("ADD", vehicle, order[at - 1] if at else 0))
            order.insert(at, vehicle)
    if rng.randrange(5) == 0:
        ops.extend(("REMOVE", x) for x in order)
        order.clear()
    return _lines(len(ops), *ops), _lines(order or "EMPTY")


def _registry(rng):
    size = rng.randint(1, 7)
    home = rng.choice([0, size - 1, rng.randrange(size)])
    keys = [home + size * i for i in range(size + 2)]
    rng.shuffle(keys)
    ops = [("ADD", k) for k in keys]
    ops.extend([("DEL", keys[0]), ("ADD", keys[1]), ("FIND", keys[1])])
    for _ in range(8):
        key = rng.choice(keys + [0, rng.randint(0, 30)])
        ops.append((rng.choice(["ADD", "FIND", "DEL"]), key))
    # Search the entire small table. A deleted and a never-used slot are
    # equally good for insertion once absence is known.
    slots = [None] * size
    answers = []
    for op, key in ops:
        if key in slots:
            index = slots.index(key)
            answers.append(index)
            if op == "DEL":
                slots[index] = None
        elif op != "ADD":
            answers.append(-1)
        elif None not in slots:
            answers.append("FULL")
        else:
            vacant = [i for i, value in enumerate(slots) if value is None]
            index = min(vacant, key=lambda i: (i - key) % size)
            slots[index] = key
            answers.append(index)
    return _lines((size, len(ops)), *ops), _lines(*answers)


# Unit 3. Ordering and scheduling.

def _priorities(rng, manifest):
    values = [rng.randint(0, 8) for _ in range(_length(rng))]
    shape = rng.randrange(6)
    if shape == 0:
        values.sort()
    elif shape == 1:
        values.sort(reverse=True)
    elif shape == 2:
        values[rng.randrange(len(values))] = 1_000_000 if manifest else 1_000_000_000
    # Exactly one shift occurs for each strictly inverted pair.
    inversions = sum(a > b for a, b in combinations(values, 2))
    source = _lines(len(values), values)
    if manifest:
        ids = sorted(range(1, len(values) + 1), key=lambda i: values[i - 1])
        return source, _lines(inversions, ids)
    return source, str(inversions)


def _bookings(rng):
    origin = rng.choice([0, 60, 999_999_980, rng.randrange(1000)])
    jobs = []
    for _ in range(_length(rng)):
        start = origin + rng.randrange(12)
        jobs.append((start, start + rng.randint(1, 8)))
    if len(jobs) >= 3:
        # Exact handoff plus an equal start or finish to exercise the tie rule.
        a, b = jobs[0]
        jobs[1] = (b, b + 1)
        jobs[2] = rng.choice([(a, b), (a, b + 1), (a + 1, b + 1)])
    rng.shuffle(jobs)
    return jobs


def _appointments(rng):
    jobs = _bookings(rng)
    selected = []
    ready = 0
    while True:
        options = [(b, a, i) for i, (a, b) in enumerate(jobs, 1) if a >= ready]
        if not options:
            break
        ready, _, index = min(options)
        selected.append(index)
    return _lines(len(jobs), *jobs), _lines(len(selected), selected)


def _busy(rng):
    jobs = _bookings(rng)
    # Absolute times may be large, but the local span is at most 20 minutes.
    minutes = range(min(a for a, b in jobs), max(b for a, b in jobs))
    occupancy = [sum(a <= t < b for a, b in jobs) for t in minutes]
    peak = max(occupancy)
    return _lines(len(jobs), *jobs), _lines((peak, occupancy.count(peak)))


def _bays(rng):
    jobs = _bookings(rng)
    assigned = [0] * len(jobs)
    releases = []
    for i in sorted(range(len(jobs)), key=lambda i: (jobs[i][0], i)):
        start, end = jobs[i]
        free = [(t, j) for j, t in enumerate(releases) if t <= start]
        if free:
            _, bay = min(free)
            releases[bay] = end
        else:
            bay = len(releases)
            releases.append(end)
        assigned[i] = bay + 1
    return _lines(len(jobs), *jobs), _lines(len(releases), assigned)


# Unit 4. Trees and live indexes.

def _rank(rng):
    n = _length(rng)
    ids = rng.sample(range(1, 20 * n + 1), n)
    paths = {}

    def visit(ordered, prefix):
        if ordered:
            mid = (len(ordered) - 1) // 2
            key = ordered[mid]
            paths[key] = prefix + [key]
            visit(ordered[:mid], paths[key])
            visit(ordered[mid + 1:], paths[key])

    ordered = sorted(ids)
    visit(ordered, [])
    queries = [1, n, (n + 1) // 2] + [rng.randint(1, n) for _ in range(4)]
    rng.shuffle(queries)
    answers = [paths[ordered[k - 1]] for k in queries]
    return _lines((n, len(queries)), ids, *queries), _lines(*answers)


def _autocomplete(rng):
    stem = rng.choice(["hill", "east", "river", "lake", "west", "pine"])
    suffixes = ["side", "dale", "ton", "park", "end", "port", "view"]
    names = [stem, stem, stem + rng.choice(suffixes)]
    for _ in range(rng.randint(4, 9)):
        prefix = rng.choice([stem, "north", "bay", "oak"])
        names.append(prefix + rng.choice(suffixes))
    rng.shuffle(names)
    queries = [stem, stem[0], stem + "z", rng.choice(names), "zz"]
    for _ in range(3):
        name = rng.choice(names)
        queries.append(name[:rng.randint(1, len(name))])
    results = [(sum(name.startswith(q) for name in names), names.count(q))
               for q in queries]
    return _lines((len(names), len(queries)), *names, *queries), _lines(*results)


def _live_index(rng, totals):
    n = _length(rng)
    initial = [rng.randint(0, 8) for _ in range(n)]
    initial[-1] = initial[0]
    live = initial.copy()
    commands, answers = [], []
    for step in range(rng.randint(9, 16)):
        if step % 3 == 1 or (step > 2 and rng.randrange(5) == 0):
            i = rng.choice([0, n - 1, rng.randrange(n)])
            replacement = rng.choice([0, rng.randint(0, 9), 1_000_000 if totals else 10**9])
            if totals:
                commands.append(("ADD", i + 1, replacement - live[i]))
            else:
                commands.append(("SET", i + 1, replacement))
            live[i] = replacement
        else:
            left, right = (1, n) if step <= 2 else _interval(rng, n)
            part = live[left - 1:right]
            if totals:
                commands.append(("SUM", left, right))
                answers.append(sum(part))
            else:
                commands.append(("MIN", left, right))
                smallest = min(part)
                answers.append((smallest, left + part.index(smallest)))
    return _lines((n, len(commands)), initial, *commands), _lines(*answers)


def _median(rng):
    values = [rng.randint(-12, 12) for _ in range(_length(rng))]
    if len(values) >= 4:
        values[:4] = [-10**9, 10**9, values[2], values[2]]
        rng.shuffle(values)
    answers = [sorted(values[:k])[(k - 1) // 2] for k in range(1, len(values) + 1)]
    return _lines(len(values), values), _lines(*answers)


# Unit 5. Maps and reachability.

def _vertices(rng):
    n = 1 if rng.randrange(24) == 0 else rng.randint(3, 8)
    return list(range(1, n + 1))


def _links(rng, ids):
    """Mix isolated vertices, duplicate proposals, loops and connected graphs."""
    kind = rng.randrange(10)
    if kind == 0:
        return []
    order = rng.sample(ids, len(ids))
    pool = order[:-1] if len(ids) > 1 and kind <= 2 else order
    links = [(rng.choice(pool), rng.choice(pool)) for _ in range(rng.randint(7, 12))]
    if kind >= 6:
        links.extend(zip(order, order[1:]))
    elif kind <= 3:
        links.append(links[0])
    rng.shuffle(links)
    return links


def _distances(ids, links):
    """Floyd's all-pairs recurrence on tiny weighted directed graphs."""
    d = {(u, v): 0 if u == v else inf for u in ids for v in ids}
    for u, v, w in links:
        d[u, v] = min(d[u, v], w)
    for via in ids:
        for u in ids:
            for v in ids:
                d[u, v] = min(d[u, v], d[u, via] + d[via, v])
    return d


def _roads(ids, links):
    return _distances(ids, [(a, b, 1) for u, v in links for a, b in [(u, v), (v, u)]])


def _direct(rng):
    ids = _vertices(rng)
    rides = [(u, v, rng.randint(1, 20)) for u, v in _links(rng, ids)]
    if rides:
        u, v, cost = rides[0]
        rides.extend([(u, v, 1), (u, v, cost + 5)])
        rng.shuffle(rides)
    rows = []
    for origin in ids:
        row = []
        for dest in ids:
            offers = [t for u, v, t in rides if u == origin and v == dest]
            if offers:
                row.extend([dest, min(offers)])
        rows.append([len(row) // 2] + row)
    return _lines((len(ids), len(rides)), *rides), _lines(*rows)


def _hops(rng):
    ids = _vertices(rng)
    edges = _links(rng, ids)
    start, goal = rng.choices(ids, k=2)
    if len(ids) >= 4 and rng.randrange(3) == 0:
        # Two shortest paths whose first differing vertex controls the tie.
        start, a, b, goal = rng.sample(ids, 4)
        edges = [(start, a), (start, b), (a, goal), (b, goal),
                 (a, b), (b, a), (b, goal)]
        rng.shuffle(edges)
    d = _distances(ids, [(u, v, 1) for u, v in edges])
    source = _lines((len(ids), len(edges), start, goal), *edges)
    if d[start, goal] == inf:
        return source, "-1"
    path = [start]
    while path[-1] != goal:
        here = path[-1]
        # Choose the smallest next ID preserving a shortest suffix.
        path.append(min(v for u, v in edges
                        if u == here and d[v, goal] + 1 == d[here, goal]))
    return source, _lines(len(path) - 1, path)


def _depots(rng):
    ids = _vertices(rng)
    roads = _links(rng, ids)
    depots = rng.sample(ids, rng.randint(1, len(ids)))
    if len(ids) >= 3 and rng.randrange(4) == 0:
        a, between, b = rng.sample(ids, 3)
        depots = sorted([a, b], reverse=True)
        roads = [(a, between), (between, b)]
    d = _roads(ids, roads)
    results = []
    for stop in ids:
        cost, owner = min((d[u, stop], u) for u in depots)
        results.append((-1, -1) if cost == inf else (cost, owner))
    return _lines((len(ids), len(roads), len(depots)), depots, *roads), _lines(*results)


def _islands(rng):
    ids = _vertices(rng)
    roads = _links(rng, ids)
    d = _roads(ids, roads)
    rows = []
    for u in ids:
        members = [v for v in ids if d[u, v] < inf]
        rows.append((min(members), len(members)))
    return _lines((len(ids), len(roads)), *roads), _lines(len(set(rows)), *rows)


def _constraints(rng, ids):
    if len(ids) == 1 or rng.randrange(10) == 0:
        return []
    order = rng.sample(ids, len(ids))
    # Earlier positions may point to later ones, so no cycle can arise.
    choices = list(combinations(order, 2))
    return rng.choices(choices, k=rng.randint(7, 12))


def _reopen(rng):
    ids = _vertices(rng)
    edges = _constraints(rng, ids)
    if rng.randrange(3) == 0:
        if edges:
            u, v = rng.choice(edges)
            edges.append((v, u))
        else:
            edges.append((ids[0], ids[0]))
    remaining = set(ids)
    order = []
    while remaining:
        blocked = {v for u, v in edges if u in remaining}
        if not remaining - blocked:
            break
        chosen = min(remaining - blocked)
        order.append(chosen)
        remaining.remove(chosen)
    return _lines((len(ids), len(edges)), *edges), _lines("CYCLE" if remaining else order)


# Unit 6. Connecting and routing.

def _districts(rng):
    ids = _vertices(rng)
    roads = _links(rng, ids) or [(rng.choice(ids), rng.choice(ids))]
    # Relabel every member of a merged group. A full scan is cheap here.
    labels = ids.copy()
    answers = []
    for u, v in roads:
        old, new = labels[u - 1], labels[v - 1]
        labels = [new if label == old else label for label in labels]
        groups = set(labels)
        answers.append((len(groups), max(labels.count(label) for label in groups)))
    return _lines((len(ids), len(roads)), *roads), _lines(*answers)


def _weights(rng, ids):
    scale = rng.choice([1, 1, 1, 100_000_000])
    return [(u, v, rng.randint(0, 10) * scale) for u, v in _links(rng, ids)]


def _network(rng):
    ids = _vertices(rng)
    edges = _weights(rng, ids)
    # Prim's cut rule, recomputed by scanning all proposals at each step.
    reached = {1}
    total = 0
    while len(reached) != len(ids):
        crossing = [(w, u, v) for u, v, w in edges if (u in reached) != (v in reached)]
        if not crossing:
            total = -1
            break
        weight, u, v = min(crossing)
        reached.update([u, v])
        total += weight
    return _lines((len(ids), len(edges)), *edges), str(total)


def _critical(rng):
    ids = _vertices(rng)
    edges = _constraints(rng, ids)
    durations = [rng.choice([1_000_000_000, rng.randint(1, 18)]) for _ in ids]

    @lru_cache(None)
    def finish(job):
        before = [finish(u) for u, v in edges if v == job]
        return max(before, default=0) + durations[job - 1]

    results = [finish(job) for job in ids]
    return _lines((len(ids), len(edges)), durations, *edges), _lines(max(results), results)


def _quickest(rng):
    ids = _vertices(rng)
    rides = _weights(rng, ids)
    source = rng.choice(ids)
    d = _distances(ids, rides)
    answers = [d[source, v] if d[source, v] != inf else -1 for v in ids]
    return _lines((len(ids), len(rides), source), *rides), _lines(answers)


def _transfers(rng):
    ids = _vertices(rng)
    s, t = rng.choices(ids, k=2)
    penalty = rng.choice([0, rng.randint(1, 15), 1_000_000])
    rides = [(u, v, rng.choice([1, 2, 8]), rng.randint(0, 15))
             for u, v in _links(rng, ids)]
    if len(ids) >= 3 and rng.randrange(3) == 0:
        # A slightly slower first leg can save an expensive change.
        s, via, t = rng.sample(ids, 3)
        penalty = rng.randint(4, 18)
        first = rng.randint(0, 9)
        rides = [(s, via, 1, first), (s, via, 8, first + rng.randint(1, 3)),
                 (via, t, 8, rng.randint(0, 7)), (s, t, 2, 21), (via, s, 1, 0)]
        rng.shuffle(rides)

    # Removing a loop cannot increase either the duration or the number of
    # line changes. Enumerate simple paths, keeping the previous line.
    def visit(u, previous, seen):
        if u == t:
            return 0
        best = inf
        for a, b, line, minutes in rides:
            if a != u or b in seen:
                continue
            extra = penalty if previous and line != previous else 0
            best = min(best, minutes + extra + visit(b, line, seen | {b}))
        return best

    answer = visit(s, 0, {s})
    source = _lines((len(ids), len(rides), s, t, penalty), *rides)
    return source, str(answer if answer != inf else -1)


# Unit 7. Small exhaustive checks for dynamic programs.

def _walk(rng):
    h, w = rng.randint(1, 9), rng.randint(1, 9)
    if (h, w) == (3, 4):
        w += 1
    if rng.randrange(20) == 0:
        # Open grids this large can already exceed the required modulus.
        h, w = rng.randint(18, 21), rng.randint(18, 21)
        grid = [["."] * w for _ in range(h)]
        grid[rng.randrange(1, h - 1)][rng.randrange(1, w - 1)] = "#"
    else:
        grid = [rng.choices("...#", k=w) for _ in range(h)]
        if rng.randrange(4):
            grid[0][0] = grid[-1][-1] = "."

    @lru_cache(None)
    def routes(y, x):
        if y == h or x == w or grid[y][x] == "#":
            return 0
        if (y, x) == (h - 1, w - 1):
            return 1
        return routes(y + 1, x) + routes(y, x + 1)

    source = _lines((h, w), *("".join(row) for row in grid))
    return source, str(routes(0, 0) % 1_000_000_007)


def _passes(rng):
    base = rng.choice([1, 999_999_900, rng.randint(1, 9000)])
    dates = sorted(base + d for d in rng.sample(range(90), _length(rng)))
    if len(dates) >= 7 and rng.randrange(2):
        dates = sorted(set(dates + [base, base + 6, base + 7, base + 29, base + 30]))
    scale = rng.choice([1, 1, 10_000_000])
    prices = [rng.randint(1, top) * scale for top in [10, 30, 80]]

    @lru_cache(None)
    def cover(count):
        if not count:
            return 0
        # End the final pass on the latest remaining date.
        options = []
        for span, price in zip([1, 7, 30], prices):
            first = dates[count - 1] - span + 1
            unpaid = sum(d < first for d in dates[:count])
            options.append(price + cover(unpaid))
        return min(options)

    return _lines(len(dates), dates, prices), str(cover(len(dates)))


def _subsets(items):
    for count in range(len(items) + 1):
        yield from combinations(items, count)


def _kits(rng):
    capacity = rng.randint(0, 22)
    kits = [(rng.randint(1, 12), rng.choice([0, 10**9, rng.randint(1, 35)]))
            for _ in range(rng.randint(5, 10))]
    if rng.randrange(2):
        kits[-1] = kits[0]
    scores = (sum(score for _, score in subset) for subset in _subsets(kits)
              if sum(weight for weight, _ in subset) <= capacity)
    return _lines((len(kits), capacity), *kits), str(max(scores))


def _history_match(rng):
    a = [rng.randint(1, 5) for _ in range(rng.randint(1, 9))]
    b = [rng.randint(1, 5) for _ in range(rng.randint(1, 9))]
    if len(a) == len(b) == 5 or rng.randrange(8) == 0:
        b = a[::-1]
    # Removing visits while keeping their order enumerates all subsequences.
    common = set(_subsets(a)).intersection(_subsets(b))
    return _lines((len(a), len(b)), a, b), str(max(map(len, common)))


def _tour(rng):
    n = 1 if rng.randrange(25) == 0 else rng.choice([2, 3, 5, 6, 7])
    matrix = [[0 if a == b else rng.choice([-1, 0, rng.randint(1, 35)])
               for b in range(n)] for a in range(n)]
    if n > 1 and rng.randrange(5) == 0:
        for row in matrix[1:]:
            row[0] = -1
    best = inf
    for order in permutations(range(1, n)):
        path = (0,) + order + (0,)
        costs = [matrix[a][b] for a, b in zip(path, path[1:])]
        if min(costs) >= 0:
            best = min(best, sum(costs))
    return _lines(n, *matrix), str(-1 if best == inf else best)


# Unit 8. Scheduled trips and itineraries.

def _origin(rng):
    return rng.choice([0, 1430, 999_999_960, rng.randint(1, 5000)])


def _corridor(rng):
    base = _origin(rng)
    trips = [(base, base + 20), (base + 5, base + 10), (base + 7, base + 10)]
    for _ in range(rng.randint(3, 8)):
        start = base + rng.randint(1, 26)
        trips.append((start, start + rng.randint(1, 14)))
    rng.shuffle(trips)
    latest = max(d for d, a in trips)
    queries = [0, base, base + 5, base + 6, base + 7, latest, latest + 1]
    queries.extend(rng.randint(base, latest) for _ in range(3))
    rng.shuffle(queries)
    answers = []
    for ready in queries:
        choices = [(a, i) for i, (d, a) in enumerate(trips, 1) if ready <= d]
        answers.append(min(choices, default=-1))
    return _lines((len(trips), len(queries)), *trips, *queries), _lines(*answers)


def _journeys(trips, start, ready, closed, path=()):
    """Enumerate every possible sequence, including the option to stay put.

    Arrival increases strictly with each step. Even on a loop, no journey
    can use the same departure twice.
    """
    yield start, ready, path
    for i, (u, v, depart, arrive) in enumerate(trips, 1):
        if u == start and depart >= ready and i not in closed:
            yield from _journeys(trips, v, arrive, closed, path + (i,))


def _latest(trips, start, target, deadline, closed):
    if start == target:
        return deadline
    feasible = [trips[path[0] - 1][2]
                for dest, arrival, path in _journeys(trips, start, 0, closed)
                if dest == target and arrival <= deadline]
    return max(feasible, default=-1)


def _plan(trips, start, target, ready, closed):
    def preference(path):
        # On tied arrivals, the first scanned final trip wins. When the
        # final trip is the same, apply this rule to the preceding stop.
        return tuple((trips[i - 1][3], trips[i - 1][2], i) for i in reversed(path))

    candidates = [path for dest, _, path in _journeys(trips, start, ready, closed)
                  if dest == target]
    if not candidates:
        return -1
    best = min(candidates, key=preference)
    arrival = trips[best[-1] - 1][3] if best else ready
    return (arrival, len(best), *best)


def _timetable(rng, lesson):
    base = _origin(rng)
    ids = _vertices(rng)
    n = len(ids)
    start, via, target = rng.sample(ids, 3) if n >= 3 else (1, 1, 1)
    trips = []
    connection = (via, target, base + 8, base + 14)
    if rng.randrange(12):
        # A slow direct ride, a tight transfer and two first legs that tie.
        trips = [(start, target, base, base + 23),
                 (start, via, base, base + 11),
                 (start, via, base + 3, base + 8),
                 (start, via, base + rng.choice([2, 3, 4]), base + 8),
                 connection]
        if rng.randrange(3) == 0:
            trips.append((start, target, base + rng.choice([6, 8, 9]), base + 14))
        for _ in range(rng.randint(2, 6)):
            depart = base + rng.randint(0, 28)
            trips.append((rng.choice(ids), rng.choice(ids), depart, depart + rng.randint(1, 12)))
        rng.shuffle(trips)

    ready = base + rng.choice([0, 0, 2, 3, 4, 5, 30])
    deadline = base + rng.choice([0, 13, 14, 14, 16, 23, 40])
    if lesson == 37:
        earliest = [-1] * n
        for dest, arrival, _ in _journeys(trips, start, ready, set()):
            current = earliest[dest - 1]
            if current == -1 or arrival < current:
                earliest[dest - 1] = arrival
        return _lines((n, len(trips), start, ready), *trips), _lines(earliest)
    if lesson == 38:
        latest = [_latest(trips, u, target, deadline, set()) for u in ids]
        return _lines((n, len(trips), target, deadline), *trips), _lines(latest)
    if lesson == 39:
        if rng.randrange(8) == 0:
            target = start
        source = _lines((n, len(trips), start, target, ready), *trips)
        return source, _lines(_plan(trips, start, target, ready, set()))

    requests = [("PLAN", start, target, base), ("BY", start, target, base + 14)]
    commands = requests.copy()
    if trips:
        i = trips.index(connection) + 1
        commands.extend([("CLOSE", i), ("CLOSE", i), *requests,
                         ("OPEN", i), ("OPEN", i), *requests])
    for _ in range(rng.randint(4, 10)):
        if trips and rng.randrange(4) == 0:
            commands.append((rng.choice(["OPEN", "CLOSE"]), rng.randint(1, len(trips))))
        else:
            u, v = rng.choices(ids, k=2)
            commands.append(rng.choice([("PLAN", u, v, ready), ("BY", u, v, deadline)]))
    commands.extend([("BY", target, target, deadline), ("PLAN", start, target, ready)])

    answers = []
    closed = set()
    for op, *args in commands:
        if op == "OPEN":
            closed.discard(args[0])
        elif op == "CLOSE":
            closed.add(args[0])
        elif op == "PLAN":
            answers.append(_plan(trips, *args, closed))
        else:
            answers.append(_latest(trips, *args, closed))
    return _lines((n, len(trips), len(commands)), *trips, *commands), _lines(*answers)


_CASES = (
    _peak, _ranges, _rush, _departure, _board,
    _buffer, _history, _platform, _splice, _registry,
    lambda rng: _priorities(rng, True),
    lambda rng: _priorities(rng, False),
    _appointments, _busy, _bays,
    _rank, _autocomplete,
    lambda rng: _live_index(rng, True),
    lambda rng: _live_index(rng, False),
    _median,
    _direct, _hops, _depots, _islands, _reopen,
    _districts, _network, _critical, _quickest, _transfers,
    _walk, _passes, _kits, _history_match, _tour,
    _corridor,
    lambda rng: _timetable(rng, 37),
    lambda rng: _timetable(rng, 38),
    lambda rng: _timetable(rng, 39),
    lambda rng: _timetable(rng, 40),
)


def generate(lesson: int, seed: int) -> tuple[str, str]:
    """Return the input and expected output for one lesson, without final LFs."""
    if type(lesson) is not int or not 1 <= lesson <= len(_CASES):
        raise ValueError("Choose an integer lesson from 1 through 40.")
    if type(seed) is not int:
        raise TypeError("Use an integer seed.")
    return _CASES[lesson - 1](Random(seed))
