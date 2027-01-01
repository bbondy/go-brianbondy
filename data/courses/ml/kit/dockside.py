"""Run the one-day forecast study using the functions installed in rules.py."""
import argparse
import sys

import rules as r


# Synthetic daily observations. The first count is history for the first row.
COUNTS = [12, 14, 13, 7, 8, 15, 12, 14, 6, 14, 13, 8, 13, 16, 7, 14, 8, 9,
          15, 14, 7, 10, 16, 17, 9, 12, 14, 8, 12, 11]
RAIN = [0, 0, 1, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 0, 1, 1,
        0, 0, 1, 0, 0, 1, 0, 0]
NAMES = ["Constant", "Yesterday", "Rain groups", "Ridge"]


def blocks():
    pairs = r.lag_pairs(COUNTS)
    assert len(pairs) == len(RAIN)
    rows = [[x, rain, y] for (x, y), rain in zip(pairs, RAIN)]
    return rows[:17], rows[17:23], rows[23:]


def report(data, predictions):
    actual = [y for x, rain, y in data]
    absolute, squared = r.losses(predictions, actual)
    print(f"MAE {absolute/len(data):.2f} · RMSE {(squared/len(data))**0.5:.2f}")
    groups = r.weather_report([[p, y, rain] for p, (_, rain, y) in zip(predictions, data)])
    for name, (count, cost) in zip(("Dry", "Wet"), groups):
        value = f"{cost/count:.2f}" if count else "unavailable"
        print(f"  {name} · {count} days · MAE {value}")
    assert sum(bucket[1] for bucket in groups) == absolute


def run(open_test):
    # Columns by publication time: yesterday, forecast rain, actual rain, rentals.
    eligible = r.available([-20, -10, 50, 60], 0)
    if eligible != [0, 1]:
        sys.exit("Check feature availability before fitting.")
    train, valid, test = blocks()
    winner, costs = r.select(train, valid)
    print("Validation · total absolute error over six days")
    for i, name in enumerate(NAMES):
        forecasts = r.forecast(train, [row[:2] for row in valid], i)
        assert r.losses(forecasts, [row[2] for row in valid])[0] == costs[i]
        print(f"{name:<12} {costs[i]:>3}   {forecasts}")
    print("Selection ·", NAMES[winner])
    if not open_test:
        print("Record your decision. Run python3 dockside.py --test to open the holdout.")
        return
    choice, predictions, cost = r.trial(train, valid, test)
    queries = [row[:2] for row in test]
    assert choice == winner
    assert predictions == r.forecast(train + valid, queries, choice)
    assert cost == r.losses(predictions, [row[2] for row in test])[0]
    print("\nTest after refitting ·", NAMES[choice])
    print("Day  Lag  Wet  Forecast  Actual")
    for day, ((lag, wet, y), p) in enumerate(zip(test, predictions), 24):
        print(f"{day:3} {lag:4} {wet:4} {p:9} {y:7}")
    report(test, predictions)
    print("\nPrespecified baseline · Constant")
    report(test, r.forecast(train + valid, queries, 0))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--test", action="store_true", help="Open the final six days")
    try:
        run(parser.parse_args().test)
    except NotImplementedError as exc:
        sys.exit(str(exc))
