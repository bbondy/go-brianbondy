# Pathfinder · Would you change buses to save time?

A rider heads from stop 1 to stop 6 on Hillside express. One route changes buses once. Another changes three times. Every bus leaves as soon as you board. Which route would you put on a sign marked “Fewest rides”? What about “Least time”?

Try stage 1 after lesson 22. Return after lesson 29 for stages 2 and 3. This optional workshop uses the same four maps as **Route tracer → Pathfinder**. You can work entirely offline. A pencil, this folder and Python 3.9 or newer are enough. The search functions live in `starter.py`. Make your changes there. `answer.py` has a complete version to compare with afterwards.

## Read a map

Run all commands from the `paths` directory. Use a POSIX shell or Windows Command Prompt. On Windows you can substitute `py` for `python3`.

```text
6 7 1 6
1 2 8
1 3 2
2 6 5
3 4 1
4 2 1
4 5 1
5 6 2
```

The first row of `hillside.txt` means six stops, seven arrows, start at 1, head for 6. Each remaining row describes a one-way ride. For example, `1 2 8` takes eight minutes from 1 to 2. It contributes exactly one hop. All rides are available immediately. No departure times, fares or transfer delays enter the calculation.

Keep the drawing small. Use 1–6 stops with IDs from 1 through the stop count, up to 9 arrows, and integer durations from 0 to 99. Each pair of different stops can have one arrow total, in either direction. This is a restriction of the drawing. The lessons allow loops, parallel rides and larger inputs. To test the same map online, paste all rows under **Edit map and minutes** and apply the change.

## Stage 1 · Put a route on the sign

Write `bfs(neighbors, start)`. Each function in the starter takes the same arguments and returns two lists, `labels, parent`. All lists have one extra element so a stop ID works as an index. Leave slot zero unused.

- `neighbors[u]` contains `(v, minutes)` pairs sorted by destination. In Hillside, `neighbors[4]` is `[(2, 1), (5, 1)]`.
- Each label is the best ride count from `start`. Give unreachable stops `None`. The start label is zero.
- Each reached stop except the start has one immediate predecessor. All other parent entries are `None`.
- Among minimum-hop paths, choose the smaller stop ID at the first difference. Always finish the search, including when the rider starts at the goal. The workshop checks every stop.

After removing 1 you have seen stops 2 and 3. Write them in queue order. Which neighbor of 2 enters next? Give that neighbor a parent immediately. If a later ride could also reach it, what protects the earlier path?

```sh
python3 starter.py bfs < hillside.txt
python3 check.py bfs
```

For the first command the display in `roads.py` follows parent links backward and reverses the list. It sums durations separately. Your labels still count rides.

```text
Labels 0 1 1 2 3 2
Path 1 2 6
Rides 2
Minutes 13
```

Try `tie.txt`. Stop 3 appears before 2 in the file. Both routes need two rides. Predict which stop comes after 1, then move the row for 2 above the row for 3 and repeat. Why did the input order have no effect?

## Stage 2 · Offer a faster journey

Implement `dijkstra(neighbors, start)`. This time labels count minutes. Use a minimum heap of `(minutes, stop)` entries. Break equal heap priorities by taking the smaller stop ID. Keep a parent until an offer is strictly better. A later equal offer leaves the heap and parent unchanged.

Try the first few removals on paper. The frontier is written in removal order. Its internal heap layout can differ.

| Just processed | Waiting offers as (minutes, stop) | What changed |
| --- | --- | --- |
| 1 | (2, 3) (8, 2) | A later neighbor is cheaper |
| 3 | (3, 4) (8, 2) | Reaching 4 takes 2 + 1 |
| 4 | (4, 2) (4, 5) (8, 2) | A second offer for 2 beats the first |
| 2 | (4, 5) (8, 2) (9, 6) | Stop 6 is reachable |
| 5 | (6, 6) (8, 2) (9, 6) | Stop 6 just improved |

Stop 6 appeared at nine minutes. Why would returning then be wrong? Follow the parent of 6, then the parent of that stop, until you reach 1. Which two offers can you discard without scanning a single arrow?

```sh
python3 starter.py dijkstra < hillside.txt
python3 check.py dijkstra
```

Expect the following result. On the website, step 7 first marks the offer at eight minutes as old. At step 14 it finally leaves the queue.

```text
Labels 0 4 2 3 4 6
Path 1 3 4 5 6
Rides 4
Minutes 6
```

The longer chain takes 2 + 1 + 1 + 2 minutes. Two additional rides save seven minutes. Change the first duration from eight to one. Is the two-ride route now guaranteed to be displayed by both algorithms? What if that duration becomes zero?

## Stage 3 · Try to break a convincing result

1. In `tie.txt`, compare both searches. Dijkstra uses the smaller stop ID to break equal priorities. Does that imply a lexicographically smallest minimum-time path?
2. In `loop.txt`, circle the edges that take no time. Predict how often stop 2 is inserted into each queue. On paper only, try accepting equal offers in Dijkstra. Explain why the heap might never empty.
3. In `pier.txt`, the stops form one line if you ignore direction. Can you go from 1 to 5? From 5 to 1? Change `4 3 1` to `3 4 1` and set the goal to 4.
4. Replace a whole map with the single row `3 0 2 2`. What should happen to each label? Then change the goal to 1. Can a search detect the difference by looking only at the label of the start?
5. Replace every duration in Hillside with 1. Explain why the label arrays should match. Does the same argument guarantee identical parent arrays on *every* graph?

### How the check works

`check.py` calls the relevant function from `starter.py` and tries 107 maps, including 100 generated ones. It expands every path that never repeats a stop, then checks every label and reconstructed path. Removing a cycle reduces hops and cannot increase total minutes. That is why a best route always appears in the enumeration. This technique becomes expensive quickly. Keep it for small inputs.

The check enforces the full BFS tie rule and validates a minimum-time route for Dijkstra. Two fixtures also check Dijkstra’s parent choice on ties. It cannot prove that your implementation used a heap or skipped obsolete offers. For a stronger check, log every heap removal and every arrow examined on Hillside. Expect eight removals and seven examinations. Compare with **Next step** in Pathfinder.

To test the supplied implementation, run `python3 check.py bfs --answer` and `python3 check.py dijkstra --answer`. You can also use `python3 answer.py dijkstra < loop.txt`.

### Return to the lessons

The workshop display is for investigation. The lesson checkers use their own formats.

- For lesson 22, keep the four-number header and drop the last number of every ride row. Print the minimum ride count on one line and the forward path on the next. If unreachable, print `-1` alone.
- For lesson 29, drop the goal from the header and keep all three numbers on every ride row. Print the minimum minutes to every stop on one line, in ID order. Use `-1` for unreachable stops.
- Online, expand **Try this map with your lesson programs** to get both inputs and check your output. If a new test fails, save the original four-number map and the failing lesson input together.

Next, imagine the ride from 5 to 6 departs just once, three minutes after the rider starts, and every other bus is still available immediately. Even the earliest route to 5 takes four minutes. Which of your earlier answers is now invalid? The timetable project in lessons 36–40 handles rides with fixed departures.

## Answers and explanations

**Stage 1.** Removing 2 discovers 6. Queue order is now 3, then 6. The label marks 6 as seen before it can be enqueued again. On Tied arrivals, sorted neighbors put 2 before 3 in either input order. The path is 1 → 2 → 4.

**Stage 2.** The first offer to 6 is tentative. A pending stop, 5, can still beat it. Offers (8, 2) and (9, 6) both exceed their current labels when removed. After changing the first duration to one, 2 offers six minutes to 6 before 5 does. The equal offer from 5 keeps the earlier parent. Both searches display 1 → 2 → 6. Changing that duration to zero reduces the two-ride cost to five, a strict win.

**Ties.** Dijkstra takes stop 3 after one minute and offers six minutes to 4. Stop 2 takes five minutes to reach and can offer only the same total. The route through 3 survives. Sorting equal priorities by ID does nothing to change the order of *unequal* priorities 1 and 5.

**Free shuttles.** Stop 2 enters once in each search. Reaching it through 2 → 3 → 4 → 2 adds three rides and zero minutes. Accepting equal offers can keep inserting those same stops forever. A strict test also prevents that loop from changing the parent of 2. The fastest route to 5 takes three minutes. The two-ride route takes six.

**One-way pier.** From either end, stop 3 has no outgoing arrow. After the edit, 1 → 2 → 3 → 4 takes six minutes. Stop 5 still has no incoming ride.

**Staying put.** The labels are `- 0 -`. For goal 2 the route contains just the start and costs zero. For goal 1 the goal label is missing. The start label stays zero in both cases.

**Unit weights.** Every path takes as many minutes as rides, so both methods find the same values. Parent choices can differ. Try `1 → 2 → 5 → 6` and `1 → 3 → 4 → 6` as the only routes, each with all weights one. BFS places 5 ahead of 4 because 2 expanded first. Dijkstra takes 4 before 5 at the same time. Both use three rides.

**The missed connection.** The six-minute route through 5 is gone. On the original Hillside map, 1 → 3 → 4 → 2 → 6 takes nine minutes and is still possible. The two-ride path still takes thirteen minutes.
