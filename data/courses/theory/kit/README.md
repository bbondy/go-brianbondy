# The pier council

You have been asked to recommend how a town should manage shared resources. Each unit produces a short exhibit for a public meeting. Give the actual calculation, a claim it supports and one change to the rules that would make your claim fail.

Use Python 3.9 or later. No packages or network access are needed. Start with the full workbook for all forty starter files. If you downloaded only this kit, create `lessons/01/solution.py`, `lessons/02/solution.py` and so on from the starters on the website. Extract the kit into the directory containing `lessons`. Keep `extra_cases.py` beside `audit.py`.

Each program reads a single JSON array and prints a compact JSON answer. The audit runs your local programs with your own Python interpreter. Only run it on programs you trust. If using another language, change the argument list in `ask` to your usual run command. Each process starts inside its numbered folder.

For the first milestone finish lessons 1–5. From the workbook's top level run

```sh
python3 audit.py 1
```

A failing check prints its lesson, seed and input. Replay the input in that lesson folder or run `python3 ../../practice.py 3 --seed 42 --answer` for lesson 3, seed 42. Each milestone checks the current five programs and uses selected earlier ones. The council project is optional. To record progress use the regular checker from each lesson folder.

## Eight exhibits

1. **Two cafés.** The sample game in the driver has one stable cell. Both players score 2 there, yet each could have 4. Change the second table to its transpose. Revisit the difference between switching a player and relabeling a choice.
2. **A contested pier.** Explain why the top probability and left probability differ. The driver uses a game whose probabilities are exact percentages. When changing the numbers, predict the effect of rounding before you interpret a positive gain.
3. **An intersection.** Compare alternating private signals with independent fair coins. Both tables have two tickets for each row. Which conditional probabilities changed? Include the four deviation gains in order and mark the positive ones.
4. **A noisy radio.** Replay copycat against four policies. Recover the reward in a single round by subtracting two cumulative scores. Highlight the difference between a discounted stream over five periods and the assumption of an indefinitely repeated relationship.
5. **A market stall.** Check the winner, bill and truthful-report gain at three competing bid levels. Include the tie case. Does a second price protect someone who enters a bid above their private value?
6. **A council vote.** Sum the marginal credits over six arrival orders. The worth table and allocation must use the same units in the core test. Write down one pair whose complaint is justified.
7. **A ferry queue.** Compare the actual total delay with the potential at each stable split. Plot both against the number of users on A. Why does a driver who is slower than a neighbor sometimes choose to stay?
8. **A public recommendation.** Check the matching result for a blocking pair. Then open `towns.json`. Each row contains population, slope and intercept of A, slope and intercept of B, and a cap on the toll for A. Run `python3 audit.py 8` to compare your policy search with your own earlier equilibrium and cost programs.

## The final hearing

For each town, copy the following table and add one row for every toll from zero to the cap.

| Toll | Stable loads on A | Person-minutes at each load | Worst cost |
| --- | --- | --- | --- |
| 0 | | | |

For the first town, a load of four on A at toll zero means four travelers each spend 8 minutes and two spend 10. This totals 52. A load of five is stable too and costs 60. The sign has to work for both. Check that your recommendation survives the lowest-toll tie rule.

Add a fourth town. Try one where every road is constant, then one where charging only on A can never fix the outcome. For an independent test, construct a graph whose vertices are the possible loads. Draw an arrow for each profitable switch. Mark vertices with no outgoing edges and compare them with your list.

End your report with a limitation. For instance, a delay charge expressed in minutes assumes everyone converts a toll to time in the same way. Show how two classes of travelers might respond differently. Specify what data you would need before making a real decision.
