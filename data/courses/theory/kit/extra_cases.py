"""Generate exact practice cases for the strategy exercises. Contains answers."""

import json
import random
from fractions import Fraction
from itertools import permutations


# Read a payoff table
def solve_1(data):
    a, b, r, c = data
    return [a[r][c], b[r][c]]


# Mark every best reply
def solve_2(data):
    a, c = data
    scores = [row[c] for row in a]
    return [i for i, s in enumerate(scores) if s == max(scores)]


# Can a strategy be discarded?
def solve_3(data):
    d = [x - y for x, y in zip(*data)]
    if min(d) > 0:
        return "strict"
    if min(d) >= 0 and max(d) > 0:
        return "weak"
    return "neither"


# Find pure Nash equilibria
def solve_4(data):
    a, b = data
    return [
        [r, c]
        for r in range(2)
        for c in range(2)
        if a[r][c] >= a[1 - r][c] and b[r][c] >= b[r][1 - c]
    ]


# A stable outcome can waste value
def solve_5(data):
    a, b, r, c = data
    count = 0
    for i in range(2):
        for k in range(2):
            x = a[i][k] - a[r][c]
            y = b[i][k] - b[r][c]
            if min(x, y) >= 0 and max(x, y) > 0:
                count += 1
    return count


# Tickets and expected utility
def solve_6(data):
    x, y, a, b = data
    p = Fraction(x * a + y * b, a + b)
    return [p.numerator, p.denominator]


# Guarantees and saddle points
def solve_7(data):
    floors = [min(row) for row in data]
    ceilings = [max(col) for col in zip(*data)]
    return [max(floors), min(ceilings)]


# Where best replies switch
def solve_8(data):
    (a, b), (c, d) = data
    left, right = a - c, b - d
    if left * right >= 0:
        return []
    p = Fraction(-right, left - right)
    return [p.numerator, p.denominator]


# Mix so neither side can improve
def solve_9(data):
    a, b = data

    def switch(table):
        (x, y), (u, v) = table
        l, r = x - u, y - v
        if l * r < 0:
            z = Fraction(-r, l - r)
            return [z.numerator, z.denominator]

    p = switch(zip(*b))
    q = switch(a)
    return [p, q] if p and q else []


# A certificate for a proposed mix
def solve_10(data):
    a, b, p, q = data

    def gain(table, own, rival):
        u, v = [x * rival + y * (100 - rival) for x, y in table]
        return 100 * max(u, v) - own * u - (100 - own) * v

    return [gain(a, p, q), gain(zip(*b), q, p)]


# Hindsight as a benchmark
def solve_11(data):
    a, h = data
    actual = sum(a[r][c] for r, c in h)
    fixed = [sum(row[c] for r, c in h) for row in a]
    return max(0, max(fixed) - actual)


# Fictitious play
def solve_12(data):
    a, h = data
    counts = [1, 1]
    choices = []
    for c in h:
        x, y = [sum(v * w for v, w in zip(row, counts)) for row in a]
        choices.append(int(y > x))
        counts[c] += 1
    return choices


# A signal in an envelope
def solve_13(data):
    w, r = data
    if not sum(w[r]):
        return []
    p = Fraction(w[r][0], sum(w[r]))
    return [p.numerator, p.denominator]


# A referee worth obeying
def solve_14(data):
    a, b, w = data
    gains = []
    for r in range(2):
        gains.append(
            sum(w[r][c] * (a[1 - r][c] - a[r][c]) for c in range(2))
        )
    for c in range(2):
        gains.append(
            sum(w[r][c] * (b[r][1 - c] - b[r][c]) for r in range(2))
        )
    return gains


# Design a fair signal
def solve_15(data):
    a, b, k = data
    best = None
    for x in range(k + 1):
        for y in range(k - x + 1):
            for z in range(k - x - y + 1):
                w = [[x, y], [z, k - x - y - z]]
                if any(
                    sum(
                        w[i][j] * (a[1 - i][j] - a[i][j]) for j in range(2)
                    )
                    > 0
                    for i in range(2)
                ):
                    continue
                if any(
                    sum(
                        w[i][j] * (b[i][1 - j] - b[i][j]) for i in range(2)
                    )
                    > 0
                    for j in range(2)
                ):
                    continue
                u, v = [
                    sum(
                        w[i][j] * m[i][j]
                        for i in range(2)
                        for j in range(2)
                    )
                    for m in (a, b)
                ]
                if u == v and (best is None or u + v > best):
                    best = u + v
    return best if best is not None else "none"


# Solve the last decision first
def solve_16(data):
    stop, left, right = data
    r = int(right[1] > left[1])
    leaf = [left, right][r]
    return [int(leaf[0] > stop[0]), r]


# Fold a game tree
def solve_17(data):
    live = list(range(len(data)))
    while len(live) > 1:
        turn = (len(live).bit_length() - 2) % 2
        live = [
            max(live[i : i + 2], key=lambda k: data[k][turn])
            for i in range(0, len(live), 2)
        ]
    return live[0]


# Value a stream of rewards
def solve_18(data):
    a, b, rewards = data
    p = Fraction(0)
    for x in reversed(rewards):
        p = x + Fraction(a, b) * p
    return [p.numerator, p.denominator]


# A punishment that lasts
def solve_19(data):
    t, r, punish = data
    p = Fraction(t - r, t - punish)
    return [p.numerator, p.denominator]


# A tournament with memory
def solve_20(data):
    a, b, n, error = data

    def choose(k, h):
        if k == "T":
            return h[-1] if h else 0
        if k == "G":
            return int(1 in h)
        return int(k == "D")

    x, y = [], []
    points = [[3, 0], [5, 1]]
    s, t = 0, 0
    for i in range(1, n + 1):
        p, q = choose(a, y) ^ (i == error), choose(b, x)
        s += points[p][q]
        t += points[q][p]
        x.append(p)
        y.append(q)
    return [s, t]


# Learn from a noisy signal
def solve_21(data):
    a, b, x, y = data
    if a * x + b * y == 0:
        return []
    p = Fraction(a * x, a * x + b * y)
    return [p.numerator, p.denominator]


# A best reply for every type
def solve_22(data):
    price, values, chances = data
    return [int(v * p > 100 * price) for v, p in zip(values, chances)]


# Can a signal separate types?
def solve_23(data):
    base, badge, a, b = data
    gap = badge - base
    return [int(gap >= a), int(gap <= b)]


# Payment rules change incentives
def solve_24(data):
    v, b = data
    i = b.index(max(b))
    x, y = sorted(b, reverse=True)[:2]
    return [i, x, y, v[i] - x, v[i] - y]


# Audit truth telling
def solve_25(data):
    v, rivals = data
    m = max(rivals)

    def utility(b, first):
        return v - (b if first else m) if b >= m else 0

    return [
        max(utility(b, f) for b in range(101)) - utility(v, f)
        for f in (True, False)
    ]


# Bargain over the gains
def solve_26(data):
    (a, b), offers = data
    best, i = -1, -1
    for k, (x, y) in enumerate(offers):
        if x >= a and y >= b and (x - a) * (y - b) > best:
            best, i = (x - a) * (y - b), k
    return i


# Who could walk away?
def solve_27(data):
    v, pay, m = data
    return v[m - 1] - sum(x for i, x in enumerate(pay) if m & (1 << i))


# Is the allocation in the core?
def solve_28(data):
    v, pay = data
    if sum(pay) != v[-1]:
        return 0
    for m in range(1, 7):
        if sum(x for i, x in enumerate(pay) if m & (1 << i)) < v[m - 1]:
            return 0
    return 1


# Who made the difference?
def solve_29(data):
    v, order = data
    v = [0] + v
    team = 0
    result = [0] * 3
    for i in order:
        larger = team | (1 << i)
        result[i] = v[larger] - v[team]
        team = larger
    return result


# The Shapley value
def solve_30(data):
    v = [0] + data
    out = [0] * 3
    for order in permutations(range(3)):
        m = 0
        for i in order:
            next_m = m | (1 << i)
            out[i] += v[next_m] - v[m]
            m = next_m
    return out


# Count everyone’s minutes
def solve_31(data):
    n, a, b, c, d, x = data
    y = n - x
    return x * (a * x + b) + y * (c * y + d)


# A driver changes roads
def solve_32(data):
    def stable(n, a, b, c, d, x, toll=0):
        y = n - x
        return (x == 0 or a * x + b + toll <= c * (y + 1) + d) and (
            y == 0 or c * y + d <= a * (x + 1) + b + toll
        )

    return [x for x in range(data[0] + 1) if stable(*data, x)]


# Find the social optimum
def solve_33(data):
    n, a, b, c, d = data
    cost, x = min(
        (i * (a * i + b) + (n - i) * (c * (n - i) + d), i)
        for i in range(n + 1)
    )
    return [x, cost]


# Price of anarchy
def solve_34(data):
    def stable(n, a, b, c, d, x, toll=0):
        y = n - x
        return (x == 0 or a * x + b + toll <= c * (y + 1) + d) and (
            y == 0 or c * y + d <= a * (x + 1) + b + toll
        )

    n, a, b, c, d = data
    costs = [
        x * (a * x + b) + (n - x) * (c * (n - x) + d) for x in range(n + 1)
    ]
    if min(costs) == 0:
        return []
    p = Fraction(
        max(v for x, v in enumerate(costs) if stable(*data, x)),
        min(costs),
    )
    return [p.numerator, p.denominator]


# A potential for selfish moves
def solve_35(data):
    n, a, b, c, d, x = data
    path = []
    while True:
        y = n - x
        path.append(
            a * x * (x + 1) // 2 + b * x + c * y * (y + 1) // 2 + d * y
        )
        if x and a * x + b > c * (y + 1) + d:
            x -= 1
        elif y and c * y + d > a * (x + 1) + b:
            x += 1
        else:
            return path


# Find a blocking pair
def solve_36(data):
    p, q, m = data
    return [
        [s, t]
        for s in range(3)
        for t in range(3)
        if p[s].index(t) < p[s].index(m[s])
        and q[t].index(s) < q[t].index(m.index(t))
    ]


# Deferred acceptance
def solve_37(data):
    p, q = data
    held = [None] * 3
    next_rank = [0] * 3
    while None in held:
        s = next(i for i in range(3) if i not in held)
        t = p[s][next_rank[s]]
        next_rank[s] += 1
        if held[t] is None or q[t].index(s) < q[t].index(held[t]):
            held[t] = s
    return [held.index(i) for i in range(3)]


# A voting cycle
def solve_38(data):
    def beats(a, b):
        return sum(v.index(a) < v.index(b) for v in data) >= 2

    for a in range(3):
        if all(beats(a, b) for b in range(3) if a != b):
            return a
    return -1


# Price the delay you cause
def solve_39(data):
    n, a, b, c, d, x = data
    return [a * max(x - 1, 0), c * max(n - x - 1, 0)]


# Design a robust toll policy
def solve_40(data):
    def stable(n, a, b, c, d, x, toll=0):
        y = n - x
        return (x == 0 or a * x + b + toll <= c * (y + 1) + d) and (
            y == 0 or c * y + d <= a * (x + 1) + b + toll
        )

    n, a, b, c, d, cap = data
    cost = [
        x * (a * x + b) + (n - x) * (c * (n - x) + d) for x in range(n + 1)
    ]
    policies = []
    for t in range(cap + 1):
        loads = [x for x in range(n + 1) if stable(n, a, b, c, d, x, t)]
        policies.append([max(cost[x] for x in loads), t, loads])
    worst, t, loads = min(policies)
    return [t, worst, loads]


def draw(n, seed):
    r = random.Random(seed)
    I = r.randint

    def V(k=2):
        return [I(-6, 9) for _ in range(k)]

    def M():
        return [V(), V()]

    def P(k=3):
        return [r.sample(range(k), k) for _ in range(k)]

    def H():
        return [[I(0, 1), I(0, 1)] for _ in range(I(1, 16))]

    def R():
        return [I(1, 12)] + [I(0, 7) for _ in range(4)]

    def weights(k):
        return [I(1, 8)] + [I(0, 8) for _ in range(k - 1)]

    if n == 1:
        return [M(), M(), I(0, 1), I(0, 1)]
    if n == 2:
        return [M(), I(0, 1)]
    if n == 3:
        return M()
    if n == 4:
        return [M(), M()]
    if n == 5:
        return [M(), M(), I(0, 1), I(0, 1)]
    if n == 6:
        return V() + weights(2)
    if n == 7:
        return M()
    if n == 8:
        return M()
    if n == 9:
        return [M(), M()]
    if n == 10:
        return [M(), M(), I(0, 100), I(0, 100)]
    if n == 11:
        return [M(), H()]
    if n == 12:
        return [M(), [I(0, 1) for _ in range(I(1, 50))]]
    if n == 13:
        return [[weights(2), [I(0, 8), I(0, 8)]], I(0, 1)]
    if n == 14:
        return [M(), M(), [weights(2), weights(2)]]
    if n == 15:
        return [M(), M(), I(1, 16)]
    if n == 16:
        return [V(), V(), V()]
    if n == 17:
        return [V() for _ in range(2 ** I(1, 5))]
    if n == 18:
        return [I(0, 5), 5, V(I(1, 6))]
    if n == 19:
        return sorted(r.sample(range(-8, 17), 3), reverse=True)
    if n == 20:
        length = I(1, 100)
        return [r.choice("CDTG"), r.choice("CDTG"), length, I(0, length)]
    if n == 21:
        return [I(1, 50), I(1, 50), I(0, 100), I(0, 100)]
    if n == 22:
        count = I(2, 8)
        return [
            I(0, 60),
            [I(0, 100) for _ in range(count)],
            [I(0, 100) for _ in range(count)],
        ]
    if n == 23:
        return weights(4)
    if n == 24:
        count = I(2, 10)
        return [weights(count), weights(count)]
    if n == 25:
        return [I(0, 20), weights(I(1, 9))]
    if n == 26:
        return [V(), [V() for _ in range(I(1, 20))]]
    if n == 27:
        return [V(7), V(3), I(1, 7)]
    if n == 28:
        return [V(7), V(3)]
    if n == 29:
        return [V(7), r.sample(range(3), 3)]
    if n == 30:
        return V(7)
    if n == 31:
        return [8] + R()[1:] + [I(0, 8)]
    if n == 32:
        return R()
    if n == 33:
        return R()
    if n == 34:
        return R()
    if n == 35:
        return [6] + R()[1:] + [I(0, 6)]
    if n == 36:
        return [P(), P(), r.sample(range(3), 3)]
    if n == 37:
        return [P(), P()]
    if n == 38:
        return P()
    if n == 39:
        return [8] + R()[1:] + [I(0, 8)]
    if n == 40:
        return R() + [I(0, 12)]
    raise ValueError("Choose a lesson from 1 to 40")


def generate(lesson, seed):
    data = draw(lesson, seed)
    answers = [
        solve_1,
        solve_2,
        solve_3,
        solve_4,
        solve_5,
        solve_6,
        solve_7,
        solve_8,
        solve_9,
        solve_10,
        solve_11,
        solve_12,
        solve_13,
        solve_14,
        solve_15,
        solve_16,
        solve_17,
        solve_18,
        solve_19,
        solve_20,
        solve_21,
        solve_22,
        solve_23,
        solve_24,
        solve_25,
        solve_26,
        solve_27,
        solve_28,
        solve_29,
        solve_30,
        solve_31,
        solve_32,
        solve_33,
        solve_34,
        solve_35,
        solve_36,
        solve_37,
        solve_38,
        solve_39,
        solve_40,
    ]
    result = answers[lesson - 1](data)
    return tuple(
        json.dumps(x, separators=(",", ":")) for x in (data, result)
    )
