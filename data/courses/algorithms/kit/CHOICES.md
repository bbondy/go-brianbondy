# Four ways to the harbor

An optional project after lesson 40 · Algorithms and Data Structures

The doors of the first bus open at 08:00. You have a heavy suitcase and a ferry to catch. Is it worth making three changes to get to the dock earlier? A single earliest-arrival answer hides most of what you need to decide.

Build a program that finds the useful trade-offs between **arrival time** and **number of rides**. This is a multi-objective optimization problem. Try it on paper, then build and test a small planner. The final experiment replaces the layer-by-layer search with an event queue.

## Before you code

Open `choices.txt`. Stops 1 and 6 are the station and the dock. Each row after the header describes one ride. For example, `2 1 2 480 496` means trip 2 leaves stop 1 at minute 480 and arrives at stop 2 at minute 496. The trip ID comes first. A transfer can take zero minutes at first.

1. Trace trips 7, 8, 9 and 10. Circle the two connections where your arrival and next departure are the same minute.
2. If you're willing to change vehicles only once, which two trips work best?
3. Change the final number of the header from 0 to 1. Do you miss a ride even if it's the first vehicle you board?
4. Return to 0. Would you prefer the direct bus if your ferry boards at 09:05? What if it boards at 08:43? Assume the dock is right at the bus stop.

Check your reasoning in the website's timetable lab. Select **Four ways to the harbor**, choose PLAN and open **Compare journeys**. Choose transfer times of zero, one, two and three minutes. The comparison uses all open trips even when the step control is at the beginning.

## Contract for any language

Read one request from standard input. Lines use one space between integers.

```text
n m start goal ready change
id origin destination departure arrival
... exactly m ride rows in any order
```

- There are 1–1,000 stops numbered 1 to n and 0–10,000 rides. All stop numbers are valid.
- The ride IDs are distinct integers from 1 through 1,000,000,000. They can have gaps after closures.
- All times are integer minutes on one timeline, from 0 through 1,000,000,000. Each ride arrives strictly after it departs. The required change time is between 0 and 60 minutes inclusive.
- Board at the start at or after the ready time. Between rides at the same stop require `arrival + change <= next departure`. There is no time penalty at the destination. Waiting is allowed. Only open rides appear in the input.
- One objective counts **rides**, including the first. Four rides require three changes. Staying at your starting stop takes zero rides and arrives at the ready time.

Print the number of useful choices on the first line. For each choice print the ride count, arrival minute and trip IDs in travel order. Print choices in order of increasing ride count. Print just `0` for an unreachable goal. Starting at the goal yields `1` then a line containing `0 ready`, using the actual minute.

For each ride count select the earliest arrival. Break an arrival tie by choosing the smaller **last** trip ID. If both journeys use that same last trip, compare their prefixes by the same rule, preferring earlier arrival at the transfer stop, then smaller last trip ID. Continue backward as needed. Finally omit every choice that fails to improve on the best arrival using fewer rides.

### Why the two panels can choose different trips

Try editing the lab timetable to two stops with just these rows. Set the start to 1, the goal to 2 and the ready minute to 0.

```text
1 2 5 10
1 2 1 10
```

Both rides arrive at minute 10. Lesson 40's PLAN scans trip 2 first because it departs earlier. Trip 1 ties its arrival, so PLAN keeps trip 2. Compare journeys sees two one-ride options with equal arrival and selects trip 1 by ID. Close trip 1 and both panels should agree again. Reopen it and predict which answer changes.

### Check the harbor example

Here is the result for `choices.txt` with zero transfer time.

```text
4
1 540 1
2 526 2 3
3 518 4 5 6
4 513 7 8 9 10
```

A direct ride gets you there by 09:00. One change saves 14 minutes. A second change saves another eight, then the last change saves five. With one minute required per transfer, you cannot board trip 8 after trip 7 or trip 10 after trip 9. Trip 7 itself still works. Try the two-minute setting and explain why trip 11 now matters.

## Stage 1 · What deserves a row?

In `choices.py`, complete `dominates(a, b)`. One label dominates another if it is at least as good on every objective and strictly better on at least one. Compare these options for getting a parcel to a warehouse.

| Label | Rides | Arrival |
| --- | ---: | ---: |
| P | 1 | 80 |
| Q | 2 | 59 |
| R | 3 | 59 |
| S | 2 | 64 |
| T | 3 | 70 |

Q beats R on ride count and ties on arrival. Q also beats S by arriving earlier with the same number of rides. Compare Q with T. Both numbers are smaller, so Q dominates T as well. P and Q each offer a reason to pick them. The surviving pairs are called the **Pareto frontier**. Equal pairs do not dominate each other. Use the separate ID rule above to pick a representative.

Run `python3 test_choices.py`. The starter stops at the first unfinished check. Read the message and move on once the first stage passes. Keep assertions enabled.

## Stage 2 · Extend one prefix

`journeys.py` supplies a label with fields `count, minute, last, previous`. The last field points to an earlier label. A starting label has no previous label. Its last ID is 0, which no ride uses.

Implement `extend`. The caller is responsible for looking up a label at the ride's origin. Handle a missing label, an unreachable departure, a departure exactly at the cutoff and the first boarding. Create a new label that points to the previous one so several journeys can safely share a prefix.

Try a truck arriving at minute 14 and a train departing at minute 16. Can you board with a two-minute transfer? Would the same check work if you started at the station at minute 16? Run the checks again.

## Stage 3 · Draw the layers

Write `A[k, v]` for the earliest time at which a journey with **exactly k** rides can reach stop v. A blank cell is unreachable. Start with one cell at the source in layer zero.

Work this smaller example by hand. The ready time and change time are both zero.

```text
4 4 1 4 0 0
1 1 2 0 8
2 1 3 0 2
3 3 2 2 4
4 2 4 5 7
```

| Rides | Stop 1 | Stop 2 | Stop 3 | Stop 4 |
| ---: | ---: | ---: | ---: | ---: |
| 0 | 0 | · | · | · |
| 1 | · | 8 | 2 | · |
| 2 | · | 4 | · | · |
| 3 | · | · | · | 7 |

The first ride reaches stop 2 too late for trip 4. A later layer gets there earlier with two rides. If you write new values into the same dictionary you're reading, one pass through these rows could take three rides. Reverse the input rows to expose the mistake.

For each layer, make a fresh destination dictionary. Try extending each origin label from the old layer. Keep the candidate with the smallest `key()` at each destination. Save the goal label if its arrival improves the last saved arrival. Continue even if this layer didn't improve the goal. A prefix might improve another stop. An entirely empty layer lets you stop.

### Why one label per cell works

Fix a stop and ride count. Anything you can board after arriving late is also available if you arrive earlier, because waiting is free and the required transfer time is the same. With equal times, the preferred prefix wins every suffix tie. Therefore replacing the discarded prefix with the kept one preserves feasibility and can only improve the tie decision.

Why stop after n − 1 rides? A path with more edges must revisit a stop. Remove the loop and wait there for the next ride. At the start, removing the loop may even remove a transfer requirement. Otherwise the same transfer time still applies. This yields fewer rides with no later arrival. No journey containing a loop earns a row.

The layered approach scans m rides up to n − 1 times. With constant-time dictionary operations this costs O(nm + n) plus printing. Two layers of arrival values need O(n) space, but **keeping predecessors** can retain O(n²) labels. The total number of trip IDs you print can also reach O(n²).

## Stage 4 · Verify your choices

```sh
python3 choices.py < choices.txt
python3 test_choices.py
python3 test_choices.py --seeds 500
```

The checker enumerates every feasible path on small networks and then filters at the end. It tries equal arrivals, an empty timetable, a cycle, an overnight journey, exact transfers and randomly generated maps. It deliberately avoids large inputs because exhaustive enumeration can explode. Only run your own trusted programs.

For a different language, supply a command after `--`. For example, compile your C++17 solution with `c++ -std=c++17 choices.cpp -o planner`, then run `python3 test_choices.py -- ./planner`. Each request starts a fresh process. On Windows, use Command Prompt, `py` and `.\\planner.exe`.

Add your own counterexample. Make two equally early two-ride journeys whose first IDs and last IDs prefer different paths. Swap their input order, keeping each ID with its ride. What should stay fixed? Add a third ride that both paths can take to a new goal. The shared final ride forces the decision one step farther back.

## Stage 5 · Replace layers with a sweep

On a large sparse map most cells of the table may be blank. Try answering a different question when a ride departs. Among all eligible prefixes at this stop, which uses the fewest rides?

1. Schedule two events per trip. At departure, store its best prefix if one exists. At arrival **plus** the change time, make that trip eligible for onward connections. Retain its actual arrival minute for display.
2. At equal times process eligibility first, then departure. Within each group, process smaller trip IDs first. Initialize the source at the ready time, with no transfer penalty.
3. At each stop keep the eligible label with the fewest rides, breaking ties by earlier actual arrival then smaller last ID. All these prefixes can board the same trip, so any larger count gives the very same arrival with more rides. A later eligibility event can still bring a smaller count.
4. At the destination record every improvement in count. When two improvements share an arrival, keep only the smaller count. The events arrive in time order, so reverse the recorded list for output.

This works because the transfer time is constant. If it depended on the pair of platforms, a single eligible label might throw away the only connection that fits. Sketch a station with two distant tracks where this happens.

Sorting 2m events costs O(m log m). Each event needs a constant number of lookups and comparisons. Keep each journey as a linked chain of labels, allocating at most one per ride. Working storage is O(m + n), plus any buffered output. Time spent printing the trip IDs still matters.

## Compare the two approaches

When you're ready, inspect `choices_answer.py`. Run the following to compare both worked approaches against exhaustive search.

```sh
python3 choices_answer.py < choices.txt
python3 choices_answer.py --events < choices.txt
python3 test_choices.py --answer --seeds 1000
```

For a final experiment, create a chain of 100 stops and record how many ride inspections each algorithm performs. Double the chain length and do it again. Count inspections separately from the time taken by sorting and printing. Explain which part of the work grows fastest.
