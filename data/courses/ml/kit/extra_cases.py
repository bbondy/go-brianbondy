"""Additional Dockside practice. Independent, small reference calculations."""
import json
import math
import random
from fractions import Fraction
from statistics import mean


def compact(value):
    return json.dumps(value, separators=(",", ":"))


def nearest(x):
    return math.floor(x + Fraction(1, 2))


def average(values):
    return nearest(Fraction(sum(values), len(values)))


def votes(values):
    return int(sum(values) * 2 > len(values))


def line(points, penalty, q):
    # Pair differences eliminate the unknown intercept.
    rise = run = 0
    for i, (x, y) in enumerate(points):
        for a, b in points[:i]:
            rise += (x - a) * (y - b)
            run += (x - a) ** 2
    divisor = run + penalty * len(points)
    slope = Fraction(rise, divisor) if divisor else 0
    return nearest(mean([y + slope * (q - x) for x, y in points]))


def neighbours(rows, query, k):
    pool = rows.copy()
    labels = []
    for _ in range(k):
        match = min(pool, key=lambda row: sum((a - b)**2 for a, b in zip(row, query)))
        labels.append(match[-1])
        pool.remove(match)
    return votes(labels)


def group_impurity(labels):
    # Count ordered pairs with different labels, then multiply impurity by size.
    diff = sum(a != b for a in labels for b in labels)
    return Fraction(diff, len(labels)) if labels else 0


def branches(rows, t):
    return [[(x, y) for x, y in rows if (x > t) == side] for side in (False, True)]


def tree(rows, q, depth):
    labels = [y for x, y in rows]
    costs = {}
    for t in sorted(set(x for x, y in rows))[:-1]:
        parts = branches(rows, t)
        costs[t] = sum(group_impurity([y for _, y in part]) for part in parts)
    if not depth or not costs or len(set(labels)) == 1:
        return votes(labels)
    cut = min(costs, key=costs.get)
    return tree(branches(rows, cut)[q > cut], q, depth - 1)


def distance(a, b):
    return sum((x - y) ** 2 for x, y in zip(a, b))


def assign(rows, centres):
    return [min(range(len(centres)), key=lambda j: distance(row, centres[j])) for row in rows]


def dock(rows, inputs, model):
    # The candidates predict the training mean, yesterday's count,
    # a mean conditional on forecast rain, or a regularized trend.
    predictions = []
    for x, rain in inputs:
        if model == 3:
            raw = line([(z, y) for z, r, y in rows], 4, x)
            predictions.append(max(0, min(100, raw)))
            continue
        targets = [y for _, r, y in rows if model == 0 or r == rain]
        if not targets:
            targets = [y for _, _, y in rows]
        predictions.append(x if model == 1 else average(targets))
    return predictions


def select(rows, valid):
    errors = []
    for model in range(4):
        guesses = dock(rows, [r[:2] for r in valid], model)
        errors.append(sum(abs(row[2] - p) for row, p in zip(valid, guesses)))
    return errors.index(min(errors)), errors


def expected(n, args):
    a, *tail = args
    if n == 1:
        return [[a[j - 1], a[j]] for j in range(1, len(a))]
    if n == 2:
        v, t = tail
        return [a[:len(a) - v - t], a[len(a) - v - t:len(a) - t], a[len(a) - t:]]
    if n == 3:
        present = sorted(x for x in a if x != -1)
        fill = present[(len(present) - 1) // 2] if present else 0
        return [x if x != -1 else fill for x in tail[0]]
    if n == 4:
        errors = [abs(p - y) for p, y in zip(a, tail[0])]
        return [sum(errors), sum(e * e for e in errors)]
    if n == 5:
        return min(range(101), key=lambda c: (sum((x - c)**2 for x in a), -c))
    if n == 6:
        w, b = tail
        return [sum(x * y for x, y in zip(row, w)) + b for row in a]
    if n in (7, 10):
        return line(a, tail[1] if n == 10 else 0, tail[0])
    if n in (8, 9):
        m, b = tail[:2]
        for step in range(1 if n == 8 else tail[3]):
            dm = db = 0
            for x, y in a:
                r = m * x + b - y
                dm += r * x
                db += r
            if n == 8:
                return [dm, db]
            rate = Fraction(1, tail[2] * len(a))
            m, b = m - rate * dm, b - rate * db
        return [nearest(1000 * m), nearest(1000 * b)]
    if n == 11:
        return [nearest(1000 * math.exp(x / 10) / (1 + math.exp(x / 10))) for x in a]
    if n == 12:
        positive = [x for x, y in a if y]
        negative = [x for x, y in a if not y]
        return [sum(positive) - sum(negative), len(positive) - len(negative)]
    if n == 13:
        pairs = [(y, int(p >= tail[0])) for p, y in a]
        return [pairs.count(pair) for pair in [(1, 1), (0, 1), (1, 0), (0, 0)]]
    if n == 14:
        fp, fn = tail
        return nearest(Fraction(2000 * a, 2 * a + fp + fn)) if a else 0
    if n == 15:
        fp, fn = tail
        def cost(t):
            return sum((fn if y else fp) for p, y in a if int(p >= t) != y)
        best = min(range(102), key=cost)
        return [best, cost(best)]
    if n == 16:
        return sorted({v for v in a if v in tail[0]})
    if n == 17:
        width = max(a) - min(a)
        return [nearest(Fraction(1000 * (v - min(a)), width)) if width else 0 for v in tail[0]]
    if n == 18:
        return neighbours(a, *tail)
    if n == 19:
        return sum(neighbours(a[:i] + a[i + 1:], row[:2], tail[0]) != row[2]
                   for i, row in enumerate(a))
    if n == 20:
        return [abs(a[i] - average(a[i - tail[0]:i])) for i in range(tail[0], len(a))]
    if n == 21:
        loss = sum(group_impurity([y for x, y in p]) for p in branches(a, tail[0]))
        return nearest(1000 * loss / len(a))
    if n in (22, 23):
        return [tree(a, v, n - 21) for v in tail[0]]
    if n == 24:
        return [votes(column) for column in zip(*a)]
    if n == 25:
        pred = [average(a)] * len(a)
        for cut in tail[0]:
            for lo, hi in [(0, cut), (cut, len(a))]:
                delta = average([a[j] - pred[j] for j in range(lo, hi)])
                for j in range(lo, hi):
                    pred[j] += delta
        return pred
    if n == 26:
        return [distance(v, tail[0]) for v in a]
    if n == 27:
        return [average(axis) for axis in zip(*a)]
    if n == 28:
        return assign(a, tail[0])
    if n == 29:
        centres = tail[0]
        for step in range(tail[1]):
            groups = [[] for _ in centres]
            for p, k in zip(a, assign(a, centres)):
                groups[k].append(p)
            centres = [[average(axis) for axis in zip(*g)] if g else c
                       for c, g in zip(centres, groups)]
        return centres
    if n == 30:
        return sum(min(distance(p, c) for c in tail[0]) for p in a)
    if n == 31:
        return [[max(0, x), int(x>0)] for x in a]
    if n == 32:
        weights, biases = tail
        return [max(0, sum(v * w for v, w in zip(a, row)) + b) for row, b in zip(weights, biases)]
    if n == 33:
        return [nearest(1000 / sum(math.exp(y - x) for y in a)) for x in a]
    if n in (34, 35):
        target, u, v = tail[:3]
        for i in range(1 if n == 34 else tail[4]):
            h = max(0, a * u)
            r = h * v - target
            du, dv = (r * v * a if h else 0), r * h
            if n == 34:
                return [du, dv]
            rate = Fraction(1, tail[3])
            u, v = u - du * rate, v - dv * rate
        return [nearest(1000 * u), nearest(1000 * v)]
    if n == 36:
        return [j for j, t in enumerate(a) if t<=tail[0]]
    if n == 37:
        return dock(a, *tail)
    if n == 38:
        best, errors = select(a, tail[0])
        return [best, errors]
    if n == 39:
        return [[sum(g==i for _, _, g in a), sum(abs(p - y) for p, y, g in a if g==i)]
                for i in (0, 1)]
    if n == 40:
        valid, test = tail
        best, _ = select(a, valid)
        guesses = dock(a + valid, [r[:2] for r in test], best)
        return [best, guesses, sum(abs(r[2] - p) for r, p in zip(test, guesses))]
    raise ValueError("Choose a lesson from 1 to 40")


def inputs(n, randomizer):
    pick = randomizer.randint
    size = pick(1, 12)
    width = pick(1, 5)

    def values(length=size, lo=0, hi=100):
        return [pick(lo, hi) for _ in range(length)]

    def matrix(count=size, cols=width):
        return [values(cols, -5, 5) for _ in range(count)]

    def demands(count=size):
        return [[pick(0, 24), pick(0, 1), pick(0, 24)] for _ in range(count)]

    def labels():
        return [[pick(-5, 5), pick(0, 1)] for _ in range(size)]

    if n == 1:
        return [values(size + 1)]
    if n == 2:
        return [values(size + 6), pick(1, 3), pick(1, 3)]
    if n == 3:
        return [[-1 if pick(0, 3)==0 else pick(0, 100) for _ in range(size)], [-1] + values(width) + [-1]]
    if n == 4:
        return [values(), values()]
    if n == 5:
        return [values()]
    if n == 6:
        return [matrix(), values(width, -5, 5), pick(-5, 5)]
    if n in (7, 8, 9, 10):
        rows = matrix(cols=2)
        if n in (7, 10):
            return [rows, pick(-10, 10)] + ([pick(1, 20)] if n==10 else [])
        return [rows, pick(-3, 3), pick(-3, 3)] + ([pick(16, 50), pick(1, 8)] if n==9 else [])
    if n == 11:
        return [values(size, -100, 100)]
    if n == 12:
        return [labels()]
    if n in (13, 15):
        rows = [[pick(0, 100), pick(0, 1)] for _ in range(size)]
        return [rows, randomizer.choice(rows)[0]] if n==13 else [rows, pick(1, 9), pick(1, 9)]
    if n == 14:
        return values(3)
    if n == 16:
        return [values(size, 0, 8), values(width, 0, 8)]
    if n == 17:
        return [values(), values(width)]
    if n in (18, 19):
        rows = [v + [pick(0, 1)] for v in matrix(size + 1, 2)]
        return [rows] + ([values(2, -5, 5)] if n==18 else []) + [pick(1, size)]
    if n == 20:
        return [values(size + 1), pick(1, size)]
    if n == 21:
        return [labels(), pick(-5, 5)]
    if n in (22, 23):
        return [labels(), values(width, -6, 6)]
    if n == 24:
        return [[values(width, 0, 1) for _ in range(size)]]
    if n == 25:
        return [values(size + 1), values(width, 1, size)]
    if n == 26:
        return [matrix(), values(width, -5, 5)]
    if n == 27:
        return [matrix()]
    if 28<=n<=30:
        return [matrix(cols=2), matrix(width, 2)] + ([pick(1, 6)] if n==29 else [])
    if n == 31:
        return [values(size, -20, 20)]
    if n == 32:
        return [values(width, -5, 5), matrix(), values(size, -5, 5)]
    if n == 33:
        offset = pick(-10000, 10000)
        return [values(width, offset - 5, offset + 5)]
    if n == 34:
        return values(4, -5, 5)
    if n == 35:
        return [pick(-2, 2), pick(-3, 3), pick(-2, 2), pick(-2, 2), pick(32, 64), pick(1, 4)]
    if n == 36:
        return [values(size, -60, 60), pick(-20, 20)]
    if n == 37:
        return [demands(), [r[:2] for r in demands(width)], pick(0, 3)]
    if n == 38:
        return [demands(), demands(width)]
    if n == 39:
        return [[[x, y, r] for x, r, y in demands()]]
    if n == 40:
        return [demands(), demands(width), demands(pick(1, 8))]
    raise ValueError("Choose a lesson from 1 to 40")


def generate(lesson, seed):
    args = inputs(lesson, random.Random(seed))
    return compact(args), compact(expected(lesson, args))
