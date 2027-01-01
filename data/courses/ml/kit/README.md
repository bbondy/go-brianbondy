# Dockside · A machine learning field notebook

The fictional Dockside depot wants a one-day forecast of completed bike rentals. This folder starts as a collection of empty functions. After the first five lessons it can measure how badly a simple forecast misses. By lesson 40 you can choose a model, refit it and publish its test results by weather. All counts are synthetic. No downloads or packages are needed after you have the kit.

## Start with a small experiment

Extract the whole ZIP and open a terminal in this directory. Use Python 3.9 or newer. On Windows, substitute `py -3` for `python3` throughout. Keep the browser course open for the lesson explanations.

1. Open `rules.py` and find the numbered function for the lesson. Write your code inside the function. Keep the function name and argument order. The final `RULES` tuple makes your functions available to the kit.
2. If starting with a standalone solution, copy its function including any **nested** helpers. Stop before `if __name__ == "__main__"`. The common imports for `math` and `Fraction` are already present. You can reuse earlier functions here. A standalone submission still needs every helper it calls.
3. To run one case, type `python3 run.py 1`, press Enter and paste `[[5,2,7]]` on its own line. A working first rule prints `[[5,2],[2,7]]`. The first bracket pair holds the function’s arguments. The inner list supplies the counts.
4. Save the downloaded checker `ml.py` here. For lesson 1 run `python3 ml.py 1 python3 run.py 1`. Change **both** numbers together for each new lesson. On Windows use `py -3 ml.py 1 py -3 run.py 1`. Paste the passing code into your lesson. A separate standalone solution works too, with `python3 ml.py 1 python3 solution.py`.
5. To try more inputs, run `python3 practice.py 1 --seed 17 --count 10 -- python3 run.py 1`. Practice and milestone checks stay local and do not issue course codes.

A function receives ordinary Python values. Return lists of integers or a single integer as the lesson requests. Keep prints for your own experiments out of the checked program. For a negative half, the higher of the two adjacent integers is the one closer to zero. Decide when to round from the lesson contract. Rounding a slope before using it can move many predictions.

## Eight investigations

Run `python3 milestone.py 1` when the first five functions work. Change the unit number at each later checkpoint. The script checks five generated cases per installed function up through that unit, then runs an experiment. Future stubs can remain empty. A failed check shows an input you can replay with `run.py`.

| Unit | Inspect the default run | Change one thing |
| --- | --- | --- |
| 1 | Compare absolute totals 11 and 8. A forecast can win on one batch and lose later. | Add a spike to the validation days and compare squared losses. |
| 2 | At x = 4 the fitted line predicts 8 and the penalized line 6. | Duplicate every row. Why does the fixed ridge penalty now have less influence? |
| 3 | Increasing the cost of a miss drops the threshold from 71 to 15. | Find an intermediate cost that changes the action on a day scored 30. |
| 4 | All three windows predict the same six dates. | Add their errors. Simulate a delay that prevents using the latest count. |
| 5 | The deeper tree changes its mind at the top of the range. | Adjust the outermost label. Draw both resulting partitions. |
| 6 | Initial costs 92 and 8 both fall to 5. | Try two identical starting representatives. Do both attract observations? |
| 7 | A negative starting weight never moves on this example. | Reverse the input sign and observe which unit is now active. |
| 8 | Four candidates give different predictions on the same six validation days. | Lock one decision before opening the test report. |

Make changes in a copy. Preserve the original version for comparison. Try writing one assertion about your expected change before running the script.

## Run a trial

The observation log lives at the top of `dockside.py`. The first count is an earlier day used only as a lag. Each following day carries a rain **forecast** available before departure. A flag of 1 means wet. The lab’s standard setting uses this same series. The first 17 labelled days form training, the next six form validation and the last six form test.

The lag is a recent actual observation. This assumes one new decision each day, after yesterday’s outcome is known. The fitting procedure stays frozen during each evaluation block. Issuing a whole week’s forecasts at once would require building different lag features.

Run `python3 dockside.py`. Before opening the test, save a short note with the deadline, allowed fields, model IDs, primary loss, tie rule, validation scorecard and selected ID. Include the constant forecast as a prespecified baseline. If any two candidates tie, choose the smaller ID. The scripts compare total absolute errors on identical dates. When you compare groups of different sizes, divide by the size before comparing.

Run `python3 dockside.py --test`. The trial refits your selected rule on the combined 23 dates and predicts six new mornings. Compare your earlier note with the report. The trace includes the lag, rain flag, decision and actual count. Find the single largest miss. Who would notice a shortage or a surplus on that day?

### Audit the result

- Recompute the six absolute misses by hand and divide their sum by six. Do the two group totals add up to the same numerator?
- Compare the winner with the constant baseline separately on wet and dry days. Is there a slice where the simpler choice wins? Count the observations behind the apparent difference.
- To check for leakage, change **only the last test target** in a copy of `COUNTS`. Neither the winner nor its predictions should change. Modifying an earlier test count can legitimately change the next day’s lag, so it is a different experiment.
- This kit leaves the data readable for learning. The holdout is a discipline you follow yourself. Once inspected it becomes familiar data. If you tune the model in response, collect fresh days for a new evaluation.

### Hand in a decision memo

Include your selected rule, the dated protocol, a table of prediction errors, the comparison against the baseline and one concrete limitation. Six test days cannot establish performance in all seasons. Completed rentals can fall when the fleet empties. State what additional log would help tell weak demand from a shortage.

For an extension, design a fifth candidate with a one-week calendar feature. Write down how to generate that feature at issue time. Compare it in a new rolling validation study, starting all candidates on the same dates. Keep the original four-model task intact for the lesson checker.
