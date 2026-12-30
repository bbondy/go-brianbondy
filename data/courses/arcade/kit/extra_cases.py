"""Optional Ember Ferry practice. All answers use only the generated inputs."""
from itertools import groupby
import json
from math import hypot
import random


def _pick(r, low, high, *edges):
    """Mix the whole interval with a few useful boundary values."""
    if edges and r.randrange(3) == 0:
        return r.choice(edges)
    return r.randint(low, high)


def _rows(grid):
    return ["".join(row) for row in grid]


def _grid(r, width, height, palette):
    return [[r.choice(palette) for _ in range(width)] for _ in range(height)]


def _positions(grid):
    return [(x, y) for y, row in enumerate(grid) for x in range(len(row))]


def _center(r):
    column = _pick(r, 0, 255, 0, 255)
    row = _pick(r, 0, 255, 0, 255)
    size = 2 * _pick(r, 1, 32, 1, 6, 32)
    bounds = [(i * size, (i + 1) * size) for i in (column, row)]
    return [column, row, size], [(a + b) // 2 for a, b in bounds]


def _markers(r):
    width = _pick(r, 1, 9, 1, 8)
    height = _pick(r, 1, 6, 1, 5)
    palette = r.choice([".", "......#*DAB", "..........A#.", "##D*BA"])
    grid = _grid(r, width, height, palette)
    objects = [[x, y, grid[y][x]] for x, y in _positions(grid) if grid[y][x] != "."]
    return [_rows(grid)], objects


def _stone(r):
    width, height = r.randint(1, 8), r.randint(1, 6)
    x = _pick(r, 0, width - 1, 0, width - 1)
    y = _pick(r, 0, height - 1, 0, height - 1)
    grid = _grid(r, width, height, "######..D*AB")
    grid[y][x] = "#"
    stones = {(a, b) for a, b in _positions(grid) if grid[b][a] == "#"}
    neighbours = [(x, y - 1), (x + 1, y), (x, y + 1), (x - 1, y)]
    mask = sum(2 ** bit for bit, point in enumerate(neighbours) if point in stones)
    return [_rows(grid), x, y], mask


def _runs(r):
    # A repeated colour on either side of a gap must become two commands.
    palette = r.choice([".00.11", "...0123456789", "0123456789"])
    pieces = [r.choice(palette) * r.randint(1, 5) for _ in range(r.randint(1, 9))]
    line = "".join(pieces)
    if r.randrange(10) == 0:
        line = r.choice(".09") * r.randint(1, 128)
    result = []
    start = 0
    for symbol, run in groupby(line):
        length = sum(1 for _ in run)
        if symbol != ".":
            result.append([start, length, int(symbol)])
        start += length
    return [line], result


def _clip(r):
    def axis():
        frame = r.randint(1, 60)
        length = _pick(r, 1, 60, 1, frame, 4096)
        start = r.choice([-length, 1 - length, 0, frame - 1, frame,
                          r.randint(-length, frame), r.randint(-4096, 4096)])
        visible = [p for p in range(frame) if start <= p < start + length]
        return start, length, frame, visible

    x, w, width, columns = axis()
    y, h, height, rows = axis()
    answer = []
    if columns and rows:
        answer = [columns[0], rows[0], len(columns), len(rows)]
    return [x, y, w, h, width, height], answer


def _pulse(r):
    count = _pick(r, 1, 128, 1, 2, 3, 128)
    hold = _pick(r, 1, 1000, 1, 2, 1000)
    cycle = list(range(count)) + list(range(count - 2, 0, -1))
    visit = r.choice([0, count - 1, len(cycle), r.randrange(1, 5000)])
    boundary = visit * hold
    tick = r.choice([max(0, boundary - 1), boundary, boundary + 1,
                     r.randint(0, 10**9), 10**9])
    return [tick, hold, count], cycle[(tick // hold) % len(cycle)]


def _clock(r):
    carry = r.randrange(20)
    elapsed = r.choice([r.randint(0, 120), r.randint(0, 10**6), 19 - carry,
                        20 - carry, 21 - carry, 0, 99, 100, 101, 10**6])
    time = carry + min(elapsed, 100)
    ticks = 0
    while time >= 20:
        time -= 20
        ticks += 1
    return [carry, elapsed], [ticks, time]


def _steer(r):
    mask = r.randrange(16)
    dx = dy = 0
    for flag, x, y in [(1, -1, 0), (2, 1, 0), (4, 0, -1), (8, 0, 1)]:
        if mask & flag:
            dx += x
            dy += y
    return [mask], [dx, dy]


def _thrust(r):
    limit = _pick(r, 1, 100, 1, 2, 100)
    old = r.choice([r.randint(-100, 100), r.randint(-2, 2), limit, -limit,
                    limit - 1, 1 - limit])
    direction = r.choice([-1, 0, 0, 1])
    velocity = old + direction
    if direction == 0:
        for _ in range(2):
            if velocity:
                velocity += 1 if velocity < 0 else -1
    return [old, direction, limit], max(-limit, min(limit, velocity))


def _project(r):
    def point():
        return r.choice([r.randint(-10**6, 10**6), 4 * r.randint(-300, 300) + 2,
                         r.randint(-12, 12), -10**6, 10**6])

    coordinates = [point(), point()]
    answer = []
    for q in coordinates:
        pixel, fraction = divmod(q, 4)
        answer.append(pixel + int(fraction >= 2))
    return coordinates, answer


def _advance(r):
    half = r.randint(1, 90)
    span = 2 * half + r.choice([0, 1, r.randint(2, 500), r.randint(1, 5000)])
    first, last = half, span - half
    start = _pick(r, first, last, first, last)
    edge = r.choice([first, last])
    aimed = edge - start + r.choice([-1, 0, 0, 1])
    speed = r.choice([r.randint(-1000, 1000), 0, max(-1000, min(1000, aimed))])
    position = start
    step = 1 if speed > 0 else -1
    final_speed = speed
    for _ in range(abs(speed)):
        if not first <= position + step <= last:
            final_speed = 0
            break
        position += step
    return [start, speed, half, span], [position, final_speed]


def _mode(r):
    current = r.choice(["ready", "fly", "pause", "clear", "lost", "won"])
    action = r.choice(["press", "blur", "reset"])
    after = current
    if action == "reset":
        after = "ready"
    elif current == "fly":
        after = "pause"
    elif action == "press":
        after = "fly"
    return [current, action], after


def _overlap(r):
    def axis():
        a = r.randint(-80000, 80000)
        w, v = r.randint(1, 10000), r.randint(1, 10000)
        b = r.choice([a, a + w, a - v, a + w - 1, a - v + 1,
                      r.randint(a - v - 5, a + w + 5)])
        length = max(0, min(a + w, b + v) - max(a, b))
        return a, w, b, v, length

    x, w, u, width, dx = axis()
    y, h, v, height, dy = axis()
    return [[x, y, w, h], [u, v, width, height]], dx * dy > 0


def _blockers(r):
    loaded = bool(r.randrange(2))
    markers = [[r.randrange(64), r.randrange(64), r.choice("#D*AB")]
               for _ in range(r.randint(0, 14))]
    solid = "#B" if loaded else "#A"
    return [markers, loaded], [[x, y] for x, y, symbol in markers if symbol in solid]


def _spans(r):
    axis = r.choice(["x", "y"])
    half = _pick(r, 1, 96, 1, 24, 48, 96)
    seam = r.randrange(65) * 48
    other = seam + r.choice([-half, half, -half + 1, half - 1, 0, r.randint(-96, 96)])
    other = max(0, min(3072, other))
    hull = set(range(other - half, other + half))
    tiles = []
    answer = []
    for _ in range(r.randint(0, 13)):
        along = r.randrange(64)
        across = max(0, min(63, seam // 48 + r.randint(-3, 2)))
        tile = [along, across] if axis == "x" else [across, along]
        if tiles and r.randrange(5) == 0:
            tile = r.choice(tiles)
        tiles.append(tile)
        along, across = tile if axis == "x" else tile[::-1]
        if hull.intersection(range(across * 48, (across + 1) * 48)):
            answer.append([along * 48, (along + 1) * 48])
    return [tiles, axis, other, half], answer


def _sweep(r):
    half = _pick(r, 1, 96, 1, 12, 96)
    start = r.randint(half + 200, 4096 - half - 200)
    direction = r.choice([-1, 1])
    distance = r.randint(1, 150)
    target = start + direction * distance

    # Construct walls in local distance from the leading or trailing hull face.
    # A nonnegative gap ensures the initial hull always fits.
    walls = []

    def wall(side, gap):
        a = start + side * (half + gap)
        b = a + side * r.randint(1, 24)
        walls.append([min(a, b), max(a, b)])

    mode = r.choice(["clear", "touch", "one short", "flush", "many", "still"])
    if mode == "touch":
        wall(direction, distance)
    elif mode == "one short":
        wall(direction, distance - 1)
    elif mode == "flush":
        wall(direction, 0)
    elif mode == "many":
        for _ in range(r.randint(2, 7)):
            wall(direction, r.randint(0, distance))
    elif mode == "still":
        target = start
    if mode != "many" and r.randrange(2):
        wall(direction, distance + 1)
    if r.randrange(3):
        wall(-direction, 0)
    r.shuffle(walls)

    # Step through the entire path to catch thin obstacles crossed in one tick.
    centre = start
    while centre != target:
        proposed = centre + direction
        if any(proposed + half > left and proposed - half < right for left, right in walls):
            break
        centre = proposed
    return [start, target, half, walls], [centre, centre != target]


def _nearest(r):
    x, y = r.randint(-9000, 9000), r.randint(-9000, 9000)
    scale = r.randint(1, 100)
    radius = 5 * scale
    pattern = r.choice(["tie", "edge", "same place", "empty", "zero", "random", "random"])
    if pattern == "tie":
        points = [(x + 3 * scale, y + 4 * scale), (x - radius, y)]
    elif pattern == "edge":
        points = [(x - 4 * scale, y - 3 * scale), (x + 1, y + radius)]
    elif pattern in ("same place", "zero"):
        radius = 0
        points = [(x, y + 1), (x - 1, y)]
        if pattern == "same place":
            points += [(x, y), (x, y)]
    elif pattern == "empty":
        points = []
    else:
        points = [(x + r.randint(-radius, radius), y + r.randint(-radius, radius))
                  for _ in range(r.randint(1, 10))]
    ids = r.sample(range(1, 1001), len(points))
    targets = [[tx, ty, key] for (tx, ty), key in zip(points, ids)]
    r.shuffle(targets)
    distances = [(hypot(tx - x, ty - y), key) for tx, ty, key in targets]
    eligible = [pair for pair in distances if pair[0] <= radius]
    return [x, y, radius, targets], min(eligible)[1] if eligible else 0


def _transfer(r):
    held = r.choice([0, 0, r.randint(1, 16), 16])
    candidate = r.choice([0, 16, r.randint(1, 16), r.randint(1, 16)])
    event = r.choice(["take", "take", "hit", "drop", "none"])
    delivered = {i for i in range(1, 17) if i != held and r.randrange(2)}

    def mask():
        return sum(2 ** (i - 1) for i in delivered)

    case = [held, mask(), event, candidate]
    if event == "take" and not held and candidate and candidate not in delivered:
        held = candidate
    if event == "drop" and held:
        delivered.add(held)
    if event in ("drop", "hit"):
        held = 0
    return case, [held, mask()]


def _patrol(r):
    low = r.randint(0, 9800)
    length = _pick(r, 0, 200, 0, 1, 2)
    high = low + length
    speed = _pick(r, 0, 1000, 0, 1, 1000)
    tick = _pick(r, 0, 10**9, 0, 1, 10**9)
    offset = r.randint(0, 10**6)
    if length and r.randrange(2):
        # Place the observation at an endpoint or a step to either side.
        offset = (r.choice([-1, 0, 1]) - speed * tick) % length + length * r.randint(1, 30)
    centre = low
    if length:
        legs, remainder = divmod(offset + speed * tick, length)
        centre = high - remainder if legs % 2 else low + remainder
    return [low, high, speed, offset, tick], centre


def _contact(r):
    shield = r.choice([0, 0, 1, r.randint(2, 1000)])
    drone, dock = bool(r.randrange(2)), bool(r.randrange(2))
    held = r.choice([0, r.randint(1, 16)])
    candidate = r.choice([0, r.randint(1, 16), r.randint(1, 16)])
    possible = [(not shield and drone, "hit"), (dock and held, "drop"),
                (not held and candidate, "take"), (True, "none")]
    outcome = next(event for condition, event in possible if condition)
    return [shield, drone, held, dock, candidate], outcome


def _hulls(r):
    hulls = _pick(r, 1, 9, 1, 2, 9)
    event = r.choice(["hit", "none", "take", "drop"])
    shield = 0 if event == "hit" else _pick(r, 0, 75, 0, 1, 75)
    case = [hulls, shield, event]
    if event == "hit":
        hulls -= 1
        shield = 75 if hulls else 0
    elif shield > 0:
        shield -= 1
    return case, [hulls, shield]


def _score(r):
    score = _pick(r, 0, 10**9, 0, 9999, 10**9)
    boundary = 50 * r.randint(1, 11)
    ticks = r.choice([boundary - 1, boundary, boundary + 1, r.randint(0, 600),
                      r.randint(0, 10**9), 0, 10**9])
    hulls = r.randint(1, 9)
    final = bool(r.randrange(2))
    # Ten five-point rewards expire one at a time.
    bonus = sum(5 for deadline in range(50, 501, 50) if ticks < deadline)
    if final:
        bonus += 25 * hulls
    return [score, ticks, hulls, final], score + 100 + bonus


def _result(r):
    count = r.randint(1, 16)
    full = 2 ** count - 1
    bank = r.choice([full, full, r.randint(0, full), full ^ (1 << r.randrange(count))])
    charts = r.randint(1, 100)
    chart = r.choice([charts, r.randint(1, charts)])
    hulls = _pick(r, 0, 9, 0, 1, 9)
    status = "fly"
    if not hulls:
        status = "lost"
    elif bin(bank).count("1") == count:
        status = "won" if chart == charts else "clear"
    return [hulls, bank, count, chart, charts], status


def _digits(r):
    width = r.randint(1, 10)
    power = 10 ** min(width, 9)
    value = r.choice([power, power - 1, r.randrange(power), r.randint(0, 10**9),
                      r.randint(0, 10**9), 0, 10**9])
    return [value, width], str(min(value, 10 ** width - 1)).zfill(width)


def _paint(r):
    grid = _grid(r, r.randint(1, 9), r.randint(1, 6), "....#*AB")
    cells = _positions(grid)
    dx, dy = r.choice(cells)
    grid[dy][dx] = "D"
    x, y = (dx, dy) if r.randrange(4) == 0 else r.choice(cells)
    mark = r.choice("DD.#*AB")
    case = [_rows(grid), x, y, mark]
    if mark == "D":
        grid[dy][dx] = "."
    if grid[y][x] != "D":
        grid[y][x] = mark
    return case, _rows(grid)


def _chart_status(rows):
    if not rows or not rows[0] or len({len(row) for row in rows}) != 1:
        return "shape"
    text = "".join(rows)
    if set(text) - set(".#*DAB"):
        return "symbol"
    if text.count("D") != 1:
        return "dock"
    if not 1 <= text.count("*") <= 16:
        return "lights"
    gates = [(x, y) for x, y in _positions(rows) if rows[y][x] in "AB"]
    for x, y in _positions(rows):
        if rows[y][x] in "D*" and any(max(abs(x - a), abs(y - b)) == 1 for a, b in gates):
            return "gate"
    return "ok"


def _inspect(r):
    # Start with a valid board. Introduce a fault, sometimes with another
    # lower-priority problem to exercise the order of the checks.
    width, height = r.randint(6, 9), r.randint(3, 6)
    grid = _grid(r, width, height, "...#")
    cells = _positions(grid)
    dock, *stars = r.sample(cells, 18)
    grid[dock[1]][dock[0]] = "D"
    fault = r.choice(["shape", "symbol", "dock", "lights", "gate", "ok"])
    count = r.choice([1, 2, 16, r.randint(1, 16)])
    if fault == "lights":
        count = r.choice([0, 17])
    for x, y in stars[:count]:
        grid[y][x] = "*"
    if fault in ("dock", "symbol") and (fault == "dock" or r.randrange(2)):
        if r.randrange(2):
            grid[dock[1]][dock[0]] = "."
        else:
            x, y = stars[-1]
            grid[y][x] = "D"
    if fault == "symbol":
        x, y = r.choice(cells)
        grid[y][x] = r.choice("?x")
    if fault == "gate":
        dx, dy = dock
        x, y = r.choice([(x, y) for x, y in cells if max(abs(dx - x), abs(dy - y)) == 1])
        grid[y][x] = r.choice("AB")
        if count == 1 and stars[0] == (x, y):
            x, y = stars[1]
            grid[y][x] = "*"
    if fault == "ok":
        # A distant gate is legal even when it makes a future trip impossible.
        for x, y in cells:
            if all(max(abs(dx - x), abs(dy - y)) > 1 for dx, dy in [dock] + stars[:count]):
                grid[y][x] = r.choice("AB")
                break
    rows = _rows(grid)
    if fault == "shape":
        if r.randrange(8) == 0:
            rows = []
        else:
            cut = r.randrange(height)
            rows[cut] = r.choice(["", rows[cut][1:], rows[cut] + "?"])
    return [rows], _chart_status(rows)


def _field(rows, loaded):
    """Assign a whole layer at a time, looking for paths from the previous layer."""
    unseen = {(x, y) for x, y in _positions(rows)
              if rows[y][x] not in ("#B" if loaded else "#A")}
    wave = {(x, y) for x, y in unseen if rows[y][x] == "D"}
    distance = [[-1 for _ in row] for row in rows]
    steps = 0
    while wave:
        unseen -= wave
        for x, y in wave:
            distance[y][x] = steps
        following = set()
        for x, y in unseen:
            adjacent = [(x, y - 1), (x, y + 1), (x - 1, y), (x + 1, y)]
            if any(point in wave for point in adjacent):
                following.add((x, y))
        wave = following
        steps += 1
    return distance


def _distances(r):
    palette = r.choice(["...##.AB*", "........", "....*##", "....AABB", "..*#AB"])
    grid = _grid(r, r.randint(2, 8), r.randint(1, 6), palette)
    x, y = r.choice(_positions(grid))
    grid[y][x] = "D"
    rows = _rows(grid)
    loaded = bool(r.randrange(2))
    return [rows, x, y, loaded], _field(rows, loaded)


def _route(r):
    args, field = _distances(r)
    dock = args[1:3]
    points = _positions(field)
    blocked = [(x, y) for x, y in points if field[y][x] < 0]
    far = max(field[y][x] for x, y in points)
    distant = [(x, y) for x, y in points if field[y][x] == far]
    x, y = r.choice(r.choice([points, blocked or points, distant, distant, [dock]]))
    case = [field, x, y]
    if field[y][x] < 0:
        return case, []
    path = [[x, y]]
    while field[y][x] > 0:
        # Row-major order among side neighbours is up, left, right, down.
        x, y = next((a, b) for a, b in points
                    if abs(x - a) + abs(y - b) == 1 and field[b][a] == field[y][x] - 1)
        path.append([x, y])
    return case, path[::-1]


def _turns(r):
    x, y = r.randint(100, 3900), r.randint(100, 3900)
    path = [[x, y]]
    previous = (1, 0)
    for _ in range(r.randint(0, 12)):
        reverse = (-previous[0], -previous[1])
        dx, dy = r.choice([(1, 0), (-1, 0), (0, 1), (0, -1), previous, reverse])
        for _ in range(r.randint(1, 5)):
            x, y = x + dx, y + dy
            path.append([x, y])
        previous = dx, dy
    if r.randrange(30) == 0:
        path = []
    # On a straight run each interior point is exactly its neighbours' midpoint.
    kept = []
    for i, point in enumerate(path):
        if i == 0 or i + 1 == len(path):
            kept.append(point)
        elif any(2 * point[k] != path[i - 1][k] + path[i + 1][k] for k in (0, 1)):
            kept.append(point)
    return [path], kept


def _itinerary(r):
    width, height = r.randint(5, 9), r.randint(2, 5)
    mode = r.choice(["open", "gate", "gate", "maze", "maze"])
    grid = _grid(r, width, height, "....#AB" if mode == "maze" else ".")
    if mode == "gate":
        # A dividing wall can have different openings for the two journeys.
        wall = r.randint(1, width - 2)
        for row in grid:
            row[wall] = "#"
        grid[r.randrange(height)][wall] = r.choice("AB#")
        if r.randrange(2):
            grid[r.randrange(height)][wall] = r.choice("AB")
    open_cells = [(x, y) for x, y in _positions(grid) if grid[y][x] == "."]
    if len(open_cells) < 2:
        open_cells = [(0, 0), (1, 0)]
    count = r.randint(1, min(16, len(open_cells) - 1))
    dock, *embers = r.sample(open_cells, count + 1)
    grid[dock[1]][dock[0]] = "D"
    for x, y in embers:
        grid[y][x] = "*"
    empty, loaded = _field(grid, False), _field(grid, True)

    visits, blocked = [], []
    for key, (x, y) in enumerate(embers, 1):
        out, back = empty[y][x], loaded[y][x]
        if out >= 0 and back >= 0:
            visits.append([key, out, back])
        else:
            reason = "both" if out < 0 and back < 0 else ("out" if out < 0 else "back")
            blocked.append([key, reason])
    visits.sort(key=lambda trip: (trip[1], trip[2], trip[0]))
    total = sum(out + back for _, out, back in visits)
    return [embers, empty, loaded], [visits, blocked, total]


_GENERATORS = (
    _center, _markers, _stone, _runs, _clip, _pulse,
    _clock, _steer, _thrust, _project, _advance, _mode,
    _overlap, _blockers, _spans, _sweep, _nearest, _transfer,
    _patrol, _contact, _hulls, _score, _result, _digits,
    _paint, _inspect, _distances, _route, _turns, _itinerary,
)


def _text(value):
    return json.dumps(value, separators=(",", ":"))


# Skip the public worked example, even for small domains such as the key mask.
_EXAMPLES = (
    '[4,1,12]',
    '[["..*","D#."]]',
    '[[".#.","###","..#"],1,1]',
    '[".220.00"]',
    '[-2,3,6,5,9,6]',
    '[13,3,4]',
    '[13,52]',
    '[11]',
    '[-5,0,6]',
    '[10,-7]',
    '[44,5,4,50]',
    '["fly","blur"]',
    '[[2,3,5,4],[6,1,3,5]]',
    '[[[0,0,"A"],[1,0,"#"],[4,3,"B"],[1,7,"*"]],true]',
    '[[[2,0],[1,1],[3,2],[1,0]],"x",46,6]',
    '[10,70,3,[[52,60],[25,27],[0,7]]]',
    '[7,8,5,[[10,12,8],[4,4,3],[8,14,1]]]',
    '[3,3,"drop",0]',
    '[12,27,4,3,4]',
    '[1,true,4,true,0]',
    '[2,0,"hit"]',
    '[280,163,2,true]',
    '[2,7,3,2,4]',
    '[93,5]',
    '[[".D.","..*"],2,1,"D"]',
    '[["D..","..*",".B."]]',
    '[["D.A*",".#..","..B."],0,0,false]',
    '[[[0,1,2],[1,2,3],[2,3,4]],2,2]',
    '[[[0,0],[1,0],[2,0],[2,1],[2,2],[1,2]]]',
    '[[[0,0],[4,0]],[[1,0,1,2,3]],[[1,0,1,-1,-1]]]',
)


def generate(lesson, seed):
    """Return one compact JSON input and its expected JSON output, without newlines."""
    if type(lesson) is not int or not 1 <= lesson <= len(_GENERATORS):
        raise ValueError("Choose an arcade lesson from 1 to 30.")
    r = random.Random(seed)
    make = _GENERATORS[lesson - 1]
    while True:
        arguments, answer = make(r)
        text = _text(arguments)
        if text != _EXAMPLES[lesson - 1]:
            return text, _text(answer)
