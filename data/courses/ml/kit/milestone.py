"""Run five fresh examples per unit and a connected experiment."""
import sys
import json

import rules as r
from extra_cases import generate
from dockside import blocks, run


def investigate(unit):
    if unit == 1:
        counts = [4, 6, 8, 8, 7, 1, 2, 0]
        train, valid, test = r.time_split(counts, 3, 1)
        fixed = [r.constant(train)] * len(valid)
        lag = [train[-1]] + valid[:-1]
        print("Validation errors · absolute and squared")
        print("Constant", r.losses(fixed, valid), "Yesterday", r.losses(lag, valid))
    if unit == 2:
        points = [[-2, -2], [-1, 0], [0, 1], [1, 4], [2, 4]]
        print("Initial gradient", r.gradient(points, 0, 0))
        print("After eight steps · thousandths", r.descend(points, 0, 0, 16, 8))
        print("At x = 4 · ordinary and ridge", r.fit_line(points, 4), r.ridge(points, 4, 4))
    if unit == 3:
        rows = [[14, 0], [35, 0], [30, 1], [61, 1], [70, 0], [89, 1]]
        for missed in (1, 4):
            threshold, cost = r.choose_threshold(rows, 2, missed)
            tp, fp, fn, tn = r.confusion(rows, threshold)
            assert cost == 2 * fp + missed * fn
            print("Miss cost", missed, "threshold", threshold, "F1 / 1000", r.f1(tp, fp, fn))
    if unit == 4:
        train, valid, _ = blocks()
        history = [row[2] for row in train + valid]
        for w in [1, 3, 5]:
            errors = r.walk_forward(history, w)[-len(valid):]
            print("Window", w, "same six validation days", errors)
    if unit == 5:
        data = [[-4, 0], [-1, 1], [0, 1], [2, 1], [5, 0]]
        queries = list(range(-5, 6))
        predictions = [f(data, queries) for f in (r.stump, r.two_levels)]
        print("Stump and deeper tree", predictions)
        for cuts in [[2], [2, 4], [2, 4, 3]]:
            y = [0, 1, 4, 5, 3]
            print("Cuts", cuts, "squared loss", r.losses(r.boost(y, cuts), y)[1])
    if unit == 6:
        points = [[-4, 1], [-3, 0], [-2, 2], [3, 1], [4, 1]]
        for start in [[points[0], points[1]], [points[0], points[-1]]]:
            costs = [r.inertia(points, start)]
            for step in range(1, 5):
                centres = r.lloyd(points, start, step)
                costs.append(r.inertia(points, centres))
            assert costs == sorted(costs, reverse=True)
            print("Start", start, "costs", costs, "groups", r.assign(points, centres))
    if unit == 7:
        for u in [-1, 1]:
            print("Input weight", u, "gradient", r.backward(1, 3, u, 1))
            for step in [1, 2, 4]:
                print("Step", step, "weights / 1000", r.train_unit(1, 3, u, 1, 40, step))
    if unit == 8:
        run(False)


def check(unit):
    for n in range(1, unit * 5 + 1):
        for seed in range(5):
            source, expected = generate(n, seed)
            actual = r.RULES[n - 1](*json.loads(source))
            if json.dumps(actual, separators=(",", ":")) != expected:
                sys.exit(f"Lesson {n}, seed {seed}. Expected {expected}, received {actual} for {source}")
    print("Verified through lesson", unit * 5)
    investigate(unit)


if __name__ == "__main__":
    if len(sys.argv) != 2 or sys.argv[1] not in list("12345678"):
        sys.exit("Choose unit 1 through 8. Try python3 milestone.py 1")
    try:
        check(int(sys.argv[1]))
    except NotImplementedError as exc:
        sys.exit(str(exc))
