"""Small seeded examples for the software renderer, using exact arithmetic.

For the raster exercises we intersect each row of pixel centers with all
three sides of a triangle. The same scan can interpolate reciprocal depth.
"""
from fractions import Fraction
from math import ceil, floor, gcd, isqrt
from random import Random
from string import ascii_uppercase


def _lines(*rows):
    """Format scalars or sequences of fields, with no trailing newline."""
    def row_text(row):
        if isinstance(row, (list, tuple)):
            return " ".join(map(str, row))
        return str(row)

    return "\n".join(map(row_text, rows))


def _flat(points):
    return [c for point in points for c in point]


def _nearest(value):
    return floor(value + Fraction(1, 2))


def _dot(a, b):
    return sum(x * y for x, y in zip(a, b))


def _delta(a, b):
    return tuple(y - x for x, y in zip(a, b))


def _point(rng, limit, dimensions=3):
    # Vary signs independently and include exact coordinate limits.
    size = rng.choice([24, limit, limit])
    values = [rng.randint(-size, size) for _ in range(dimensions)]
    values[0] = rng.choice([-1, 1]) * rng.choice([size, rng.randint(10, size)])
    return tuple(values)


# Pixels, display and segments.

def _index(rng):
    w = rng.choice([1, 10_000, rng.randint(7, 1000), rng.randint(7, 10_000)])
    h = rng.choice([1, 10_000, rng.randint(2, 1000)])
    x, y = rng.randrange(w), rng.randrange(h)
    axis = rng.randrange(5)
    if axis == 0:
        x = rng.choice([-20_000, -1, w, 20_000])
    elif axis == 1:
        y = rng.choice([-20_000, -1, h, 20_000])
    elif axis == 2:
        x, y = w - 1, h - 1
    index = y * w + x if x in range(w) and y in range(h) else -1
    return _lines((w, h, x, y)), str(index)


def _channels(rng):
    rgb = [rng.randrange(255) * 100 + rng.choice([49, 50, 51]),
           rng.choice([-1_000_000, -1, 0, 25_499, 25_500, 25_501, 1_000_000]),
           rng.randint(0, 30_000)]
    rng.shuffle(rgb)
    display = [max(0, min(255, _nearest(Fraction(v, 100)))) for v in rgb]
    return _lines(rgb), _lines(display)


def _stencil(rng):
    w = rng.randint(1, 8)
    h = rng.randint(2 if w == 2 else 1, 8)
    rows = ["".join(rng.choices("#.", k=w)) for _ in range(h)]
    palette = {".": (8, 16, 32), "#": (255, 170, 40)}
    pixels = [palette[c] for c in "".join(rows)]
    return _lines((w, h), *rows), _lines("P3", (w, h), 255, *pixels)


def _segment(rng):
    x, y = rng.randint(0, 40), rng.randint(0, 40)
    end = rng.randint(0, 40), rng.randint(0, 40)
    kind = rng.randrange(10)
    if kind == 0:
        end = (x, y)
    elif kind == 1:
        end = (x, end[1])
    elif kind == 2:
        end = (end[0], y)
    elif kind <= 5:
        # A 2:1 slope hits an exact half on every other step.
        x, y = rng.randint(10, 30), rng.randint(10, 30)
        d = rng.choice([-1, 1]) * rng.randint(1, 5)
        end = (x + 2 * d, y + rng.choice([d, -d]))
    else:
        x = rng.randint(2, 40)
    start = (x, y)
    steps = max(map(abs, _delta(start, end)))
    pixels = []
    for i in range(steps + 1):
        t = Fraction(i, steps) if steps else 0
        pixels.append([_nearest(a + t * (b - a)) for a, b in zip(start, end)])
    return _lines((*start, *end)), _lines(*pixels)


# Geometry and placement.

def _arrows(rng):
    a, b, c = [_point(rng, 10_000) for _ in range(3)]
    if rng.randrange(4) == 0:
        c = rng.choice([a, b])
    return _lines(a, b, c), _lines(_delta(a, b), _delta(a, c))


def _plane(rng):
    anchor = _point(rng, 100_000)
    normal = _point(rng, 100_000)
    point = _point(rng, 100_000)
    mode = rng.randrange(6)
    if mode == 0:
        point = anchor
    elif mode == 1:
        # A perpendicular displacement can have two nonzero components.
        x, y, z = anchor = _point(rng, 1000)
        u, v, _ = normal = _point(rng, 1000)
        point = (x - v, y + u, z)
    projection = _dot(point, normal) - _dot(anchor, normal)
    side = "ON" if not projection else ("FRONT" if projection > 0 else "BACK")
    return _lines(anchor, normal, point), _lines((projection, side))


def _triangle(rng, limit, dimensions):
    a, b, c = [_point(rng, limit, dimensions) for _ in range(3)]
    mode = rng.randrange(7)
    if mode == 0:
        b = a
    elif mode == 1:
        # Three collinear points, with the origin between the endpoints.
        b = (0,) * dimensions
        c = tuple(-v for v in a)
    elif mode == 2:
        b = (a[0], *b[1:])
    return a, b, c


def _normal(rng):
    a, b, c = _triangle(rng, 1000, 3)
    u, v = _delta(a, b), _delta(a, c)
    axes = [(1, 2), (2, 0), (0, 1)]
    normal = [u[i] * v[j] - u[j] * v[i] for i, j in axes]
    return _lines(a, b, c), _lines(normal)


def _unit(rng):
    # Squaring and summing this triple gives (a² + b² + c²)².
    a, b, c = [rng.randint(1, 35) for _ in range(3)]
    if rng.randrange(3) == 0:
        c = 0
    raw = [2 * a * b, 2 * a * c, a * a - b * b - c * c]
    mode = rng.randrange(16)
    if mode == 0:
        raw = [0, 0, 0]
    elif mode == 1:
        raw = [1, 0, 0]
    factor = rng.randint(2, 10_000 // max(1, *map(abs, raw)))
    rng.shuffle(raw)
    vector = [factor * x * rng.choice([-1, 1]) for x in raw]
    length = isqrt(_dot(vector, vector))
    result = [int(Fraction(1000 * x, length)) if length else 0 for x in vector]
    return _lines(vector), _lines(result)


def _place(rng):
    x, y, z = point = _point(rng, 100)
    shift = _point(rng, 100)
    scale = rng.randint(1, 20)
    turns = rng.choice([0, 1, 2, 3, 10**9, rng.randint(4, 10**9)])
    horizontal = [(x, z), (z, -x), (-x, -z), (-z, x)]
    u, v = horizontal[turns % 4]
    output = [scale * a + b for a, b in zip((u, y, v), shift)]
    return _lines(point, (scale, turns), shift), _lines(output)


def _camera(rng):
    eye = _point(rng, 1000)
    point = eye if rng.randrange(9) == 0 else _point(rng, 1000)
    x, y, z = _delta(eye, point)
    views = {(0, 1): (x, y, z), (1, 0): (-z, y, x),
             (0, -1): (-x, y, -z), (-1, 0): (z, y, -x)}
    facing = rng.choice(list(views))
    return _lines(eye, facing, point), _lines(views[facing])


# Projection, clipping and winding.

def _project(rng):
    w, h = rng.randint(10, 1000), rng.randint(1, 1000)
    f = rng.choice([1, 1000, rng.randint(2, 999)])
    z = rng.choice([1, f, rng.randint(1, 1000)])
    # Multiples of step give integral doubled projections on either axis.
    step = z // gcd(z, 2 * f)
    bound = 1000 // step
    x, y = [step * rng.randint(-bound, bound) for _ in range(2)]
    sx = Fraction(w, 2) + Fraction(f * x, z)
    sy = Fraction(h, 2) - Fraction(f * y, z)
    return _lines((w, h, f), (x, y, z)), _lines((int(2 * sx), int(2 * sy)))


def _intersection(rng):
    # Construct the segment around a known integral cut. Either side can
    # have zero steps, so an endpoint can lie exactly on the plane.
    near = rng.choice([1, 1000]) if rng.randrange(8) == 0 else rng.randint(3, 500)
    x, u = rng.randint(-500, 500), rng.randint(-500, 500)
    dx, dz, du = rng.randint(-50, 50), rng.randint(1, 50), rng.randint(-50, 50)
    before = rng.randint(0, 10)
    after = rng.randint(0 if before else 1, 10)
    if near == 1000:
        before, after = rng.randint(1, 10), 0
    points = [(x + k * dx, near + k * dz, u + k * du) for k in (-before, after)]
    rng.shuffle(points)
    return _lines(near, *points), _lines((x, u))


def _clip(rng):
    near = rng.choice([1, 100]) if rng.randrange(6) == 0 else rng.randint(3, 99)
    depths = [rng.choice([near, rng.randint(-100, near - 1), rng.randint(near, 100)])
              for _ in range(3)]
    letters = "ABC"
    labels = []
    for i in range(3):
        a, b = depths[i - 1], depths[i]
        if min(a, b) < near < max(a, b):
            labels.append(letters[i - 1] + letters[i])
        if b >= near:
            labels.append(letters[i])
    return _lines((near, *depths)), _lines(labels or "EMPTY")


def _fan(rng):
    n = rng.randint(0, 20)
    ids = rng.sample(range(1000), n)
    if n >= 3 and max(ids) < 100:
        ids[0] = rng.randint(100, 999)
    triangles = [(ids[0], a, b) for a, b in zip(ids[1:], ids[2:])]
    return _lines((n, *ids)), _lines(*triangles) if triangles else "NONE"


def _winding(rng):
    points = _triangle(rng, 100_000, 2)
    # Sum the signed contributions around the closed boundary.
    ring = (*points, points[0])
    area = sum(x * v - y * u for (x, y), (u, v) in zip(ring, ring[1:]))
    name = "FLAT" if not area else ("CW" if area > 0 else "CCW")
    return _lines(_flat(points)), _lines((area, name))


# Sampling and edge tests.

def _box(rng):
    w, h = rng.randint(6, 1000), rng.randint(1, 1000)

    def axis(size):
        limit = 2 * size
        mode = rng.randrange(6)
        if mode == 0:
            return [rng.randint(-10_000, 0) for _ in range(3)]
        if mode == 1:
            return [rng.randint(limit, 10_000) for _ in range(3)]
        if mode == 2:
            return [rng.randint(0, limit)] * 3
        return [rng.randint(-5, limit + 5) for _ in range(3)]

    def clip(x, limit):
        return min(limit, max(0, x))

    xs, ys = axis(w), axis(h)
    lo = clip(floor(Fraction(min(xs), 2)), w), clip(floor(Fraction(min(ys), 2)), h)
    hi = clip(ceil(Fraction(max(xs), 2)), w), clip(ceil(Fraction(max(ys), 2)), h)
    return _lines((w, h), _flat(zip(xs, ys))), _lines((*lo, *hi))


def _ownership(rng):
    a = _point(rng, 1000, 2)
    b = _point(rng, 1000, 2)
    kind = rng.randrange(4)
    if kind == 0:
        b = (a[0], b[1])
    elif kind == 1:
        b = (b[0], a[1])
    if b == a:
        b = (-a[0], a[1])
    e = 0 if rng.randrange(3) else rng.randint(-1000, 1000)
    # At a tie compare heights first, then prefer a rightward horizontal.
    owns = (b[1], -b[0]) < (a[1], -a[0])
    inside = e > 0 or (e == 0 and owns)
    return _lines((*a, *b, e)), "IN" if inside else "OUT"


def _weights(rng, limit):
    # Samples at a vertex, on a side, at the centroid or in the interior.
    first = rng.choice([limit, rng.randint(10, limit)])
    values = [first, rng.randint(1, limit), rng.randint(1, limit)]
    kind = rng.randrange(6)
    if kind == 0:
        values = [first, 0, 0]
    elif kind == 1:
        values[1] = 0
    elif kind == 2:
        values = [first] * 3
    rng.shuffle(values)
    return values


def _rgb(rng):
    return [rng.randint(0, 255) for _ in range(3)]


def _average(weights, values):
    total = sum(weights)
    return sum(Fraction(w, total) * v for w, v in zip(weights, values))


def _gradient(rng):
    weights = _weights(rng, 1_000_000)
    values = _rgb(rng)
    return _lines(weights, values), str(floor(_average(weights, values)))


def _advance(rng):
    ys = list(_point(rng, 10_000))
    if rng.randrange(4) == 0:
        ys[2] = ys[1]
    k = rng.choice([0, 1, rng.randint(2, 20), rng.randint(21, 10**9), 10**9])
    initial = [rng.randint(-10**6, 10**6) for _ in range(3)]
    # Moving one step to the right adds start_y - end_y to an edge.
    edges = [(1, 2), (2, 0), (0, 1)]
    changes = [ys[a] - ys[b] for a, b in edges]
    result = [v + k * change for v, change in zip(initial, changes)]
    return _lines((*ys, k), initial), _lines(result)


def _draw(w, h, faces):
    """Intersect a row with each triangle and interpolate along that span.

    Vertices have integral screen positions, so a row through pixel centers
    can never pass through a vertex or lie along a horizontal edge. For
    either winding the top-left convention includes the left crossing and
    excludes the right. Equal crossings leave the span empty.
    """
    image = [["."] * w for _ in range(h)]
    depth = [[0] * w for _ in range(h)]
    half = Fraction(1, 2)
    for label, points in faces:
        ring = (*points, points[0])
        for y in range(h):
            row = y + half
            hits = []
            for (ax, ay, aq), (bx, by, bq) in zip(ring, ring[1:]):
                if min(ay, by) < row < max(ay, by):
                    t = (row - ay) / (by - ay)
                    hits.append((ax + (bx - ax) * t, aq + (bq - aq) * t))
            if not hits:
                continue
            (left, q0), (right, q1) = sorted(hits)
            first = max(0, ceil(left - half))
            stop = min(w, ceil(right - half))
            for x in range(first, stop):
                t = (x + half - left) / (right - left)
                q = q0 + t * (q1 - q0)
                if q > depth[y][x]:
                    depth[y][x] = q
                    image[y][x] = label
    return _lines(*("".join(row) for row in image))


def _mask(rng):
    w = rng.randint(1, 16)
    h = rng.randint(1, 16)
    if (w, h) == (4, 3):
        w, h = h, w
    mode = rng.randrange(6)
    if mode == 0:
        # A square diagonal through pixel centers.
        size = min(w, h)
        points = [(0, 0), (size, size), rng.choice([(0, size), (size, 0)])]
    elif mode == 1:
        points = [(rng.randint(-32, 32), rng.randint(-32, 32)) for _ in range(3)]
    else:
        points = [(rng.randint(-2, w + 2), rng.randint(-2, h + 2)) for _ in range(3)]
        if mode == 2:
            points[2] = points[0]
    rng.shuffle(points)
    face = [(x, y, 1) for x, y in points]
    return _lines((w, h), _flat(points)), _draw(w, h, [("#", face)])


# Depth, materials and lighting.

def _reciprocal(rng):
    weights = _weights(rng, 10_000)
    depths = rng.choices([i for i in range(1, 121) if 120 % i == 0], k=3)
    value = _average(weights, [Fraction(1, z) for z in depths])
    return _lines(weights, depths), str(floor(120 * value))


def _fragments(rng):
    w = rng.choice([1, 60, rng.randint(2, 24), rng.randint(2, 24)])
    submissions = []
    if rng.randrange(10):
        x = rng.randrange(w)
        q = rng.randint(2, 10**6)
        labels = rng.sample(ascii_uppercase, 3)
        submissions = [(x, q - 1, labels[0]), (x, q, labels[1]), (x, q, labels[2])]
        for _ in range(rng.randint(3, 18)):
            submissions.append((rng.randrange(w), rng.randint(1, 10**6),
                                rng.choice(ascii_uppercase)))
    row = []
    for x in range(w):
        group = [(q, label) for col, q, label in submissions if x == col]
        # max keeps the first occurrence of the largest key.
        _, winner = max(group, key=lambda pair: pair[0], default=(0, "."))
        row.append(winner)
    return _lines((w, len(submissions)), *submissions), "".join(row)


def _sun(rng):
    def orient(triple):
        return tuple(v * rng.choice([-1, 1]) for v in rng.sample(triple, 3))

    triples = [(36, 48, 80), (48, 60, 64), (0, 0, 100)]
    normal = orient(rng.choice(triples))
    light = orient(rng.choice(triples + [(0, 60, 80), (0, 28, 96)]))
    kind = rng.randrange(14)
    if kind == 0:
        light = normal
    elif kind == 1:
        light = tuple(-c for c in normal)
    # For equal-length vectors, squared distance gives 2L²(1 - cosine).
    delta = _delta(normal, light)
    cosine = 1 - Fraction(_dot(delta, delta), 20_000)
    intensity = 250 + floor(750 * max(0, cosine))
    return _lines(normal, light), str(intensity)


def _material(rng):
    rgb = _rgb(rng)
    light = rng.choice([1000, rng.randint(0, 1000), rng.randint(0, 1000)])
    tile = rng.randint(0, 100)
    if rng.randrange(5) == 0:
        light, tile = 500, 100
        rgb[0] = 2 * rng.randrange(128) + 1
    elif rng.randrange(6) == 0:
        tile = 0
    else:
        rgb[0] = rng.randint(6, 255)
    factor = Fraction(light, 1000) * Fraction(tile, 100)
    return _lines((*rgb, light, tile)), _lines([_nearest(v * factor) for v in rgb])


def _uv(rng):
    weights = _weights(rng, 10_000)
    q = [rng.randint(1, 10_000) for _ in range(3)]
    if rng.randrange(6) == 0:
        q = [q[0]] * 3
    us = [rng.randint(0, 10_000) for _ in range(3)]
    vs = [rng.randint(0, 10_000) for _ in range(3)]
    # Divide the interpolated u*q and v*q by the interpolated q.
    divisor = _average(weights, q)
    result = []
    for axis in (us, vs):
        products = [v * d for v, d in zip(axis, q)]
        result.append(floor(_average(weights, products) / divisor))
    return _lines(*zip(weights, q, us, vs)), _lines(result)


def _checker(rng):
    def coordinate():
        cell = rng.randint(-9999, 9999)
        return 100 * cell + rng.choice([-1, 0, 1, rng.randint(-99, 99)])

    u, v = coordinate(), coordinate()
    if abs(u) < 100 or rng.randrange(3) == 0:
        u = rng.choice([-1_000_000, -101, -100, -99, -1, 0, 1, 1_000_000])
        v = rng.randint(2, 9999) * rng.choice([-100, 100])
    bright = (u // 100 + v // 100) % 2 == 0
    return _lines((u, v)), "100" if bright else "50"


def _haze(rng):
    z = rng.choice([1, 7, 8, 13, 18, 19, 1000, rng.randint(1, 1000), rng.randint(8, 18)])
    surface, haze = _rgb(rng), _rgb(rng)
    surface[0] = rng.choice([0, 255])
    t = min(1, max(0, Fraction(z - 7, 12)))
    rgb = [_nearest(a + t * (b - a)) for a, b in zip(surface, haze)]
    return _lines(z, surface, haze), _lines(rgb)


# Meshes, image filtering and complete scenes.

def _mesh(rng):
    count = rng.choice([1, 100]) if rng.randrange(6) == 0 else rng.randint(2, 20)
    faces = []
    if rng.randrange(12):
        # Reuse a corner twice in one face and share it with another face.
        vertex = rng.randrange(count)
        faces = [(vertex, vertex, rng.randrange(count)), (0, vertex, count - 1)]
        for _ in range(rng.randint(1, 13)):
            faces.append(tuple(rng.randrange(count) for _ in range(3)))
    corners = _flat(faces)
    result = [corners.count(i) for i in range(count)]
    return _lines((count, len(faces)), *faces), _lines(result)


def _downsample(rng):
    w = 2 * rng.randint(1, 8)
    h = 2 * rng.randint(1, 8)
    image = [[rng.randint(0, 255) for _ in range(w)] for _ in range(h)]
    # Exercise all four possible remainders, including halves.
    base = rng.randint(1, 252)
    image[0][:2] = [base, base]
    image[1][:2] = [base, base + rng.randrange(4)]
    result = []
    for y in range(0, h, 2):
        paired = [a + b for a, b in zip(image[y], image[y + 1])]
        row = [_nearest(Fraction(a + b, 4)) for a, b in zip(paired[::2], paired[1::2])]
        result.append(row)
    return _lines((w, h), *image), _lines(*result)


def _scene(rng):
    w, h = 2 * rng.randint(1, 8), 2 * rng.randint(1, 8)
    f = rng.randint(1, 12)
    mode = rng.randrange(10)
    triangles = []
    if mode in (1, 2, 3, 4):
        # Design the silhouette in screen space and lift it to two depths.
        # Both f and 2f divide 12. All camera offsets are integral.
        f = rng.choice([1, 2, 3, 6])

        def lift(x, y, scale):
            return ((x - w // 2) * scale, (h // 2 - y) * scale, f * scale)

        if mode == 1:
            # Two triangles meet along a shared edge.
            a, b = lift(0, 0, 1), lift(w, 0, 1)
            c, d = lift(w, h, 1), lift(0, h, 1)
            triangles = [(a, b, c), (d, c, a)]
        else:
            # Equal silhouettes with varying q. Reverse a face to test
            # depth ties, or reverse its slope to change the nearer side.
            left, right, tip = lift(0, 0, 1), lift(w, 0, 2), lift(w // 2, h, 1)
            triangles = [(left, right, tip)]
            if mode == 2:
                triangles.append((tip, right, left))
            else:
                triangles.append((lift(0, 0, 2), lift(w, 0, 1), tip))

    def vertex():
        z = rng.choice([1, 2, 3, 4, 6, 12])
        step = z // gcd(z, f)
        # Keep projections integral and at most 16 pixels from the center.
        limit = min(24, (16 * z) // f) // step
        x, y = [step * rng.randint(-limit, limit) for _ in range(2)]
        return x, y, z

    if mode >= 4:
        for _ in range(rng.randint(2, 6)):
            a, b, c = vertex(), vertex(), vertex()
            if rng.randrange(9) == 0:
                c = a
            triangles.append((a, b, c))
    rng.shuffle(triangles)
    labels = rng.sample(ascii_uppercase[1:], len(triangles))
    records = []
    faces = []
    for label, vertices in zip(labels, triangles):
        records.append((label, *_flat(vertices)))
        projected = [(w // 2 + f * x // z, h // 2 - f * y // z, Fraction(1, z))
                     for x, y, z in vertices]
        faces.append((label, projected))
    return _lines((w, h, f, len(records)), *records), _draw(w, h, faces)


_CASES = (
    _index, _channels, _stencil, _segment, _arrows,
    _plane, _normal, _unit, _place, _camera,
    _project, _intersection, _clip, _fan, _winding,
    _box, _ownership, _gradient, _advance, _mask,
    _reciprocal, _fragments, _sun, _material, _uv,
    _checker, _haze, _mesh, _downsample, _scene,
)


def generate(lesson: int, seed: int) -> tuple[str, str]:
    """Return one input and expected output without trailing line breaks."""
    if type(lesson) is not int or not 1 <= lesson <= len(_CASES):
        raise ValueError("Choose an integer lesson from 1 through 30.")
    if type(seed) is not int:
        raise TypeError("Use an integer seed.")
    return _CASES[lesson - 1](Random(seed))
