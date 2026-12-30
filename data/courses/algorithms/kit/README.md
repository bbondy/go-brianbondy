# Build a transit planner

Use this kit with Algorithms and Data Structures. The project takes place on a small fictional transit network. All times and routes are original examples. The text files work with any programming language. The helper scripts require Python 3.9 or newer and use the standard library.

## Explore a map before adding departure times

After lesson 22, open [Pathfinder](paths/README.md) to put the fewest-ride route on a sign. After lesson 29, test how much time an extra change can save. The optional workshop contains four maps, a starter, a worked solution and an independent checker. On the website, open **Route tracer → Pathfinder** to inspect each queue operation on those maps.

## See a completed itinerary

Open a terminal inside the extracted kit directory. Try a replay before writing any code.

```sh
python3 replay.py morning.txt morning.answers.txt
python3 replay.py overnight.txt overnight.answers.txt
```

On Windows you can usually substitute `py` for `python3`. The first morning journey leaves stop 1 on the express at 08:15. It reaches stop 5 at 08:47. Four connected rides take 32 minutes and waiting accounts for another 10 minutes. Closing the express changes the arrival to 09:10.

The overnight example uses a single continuous timeline. Minute 1450 means 00:10 on day 1. Two journeys reach the same target at that minute. Check which one the forward scan keeps, then compare it with the latest start reported by the backward scan.

## Build in stages

1. Use `field_notes.md` for a short integration project after each of the first seven units. These projects share a stop directory and small records. Work independently of the checker and keep your own tests.
2. In lesson 36, index direct trips on a single corridor. Try the two morning rides from stop 1 to stop 2. Why can the later trip help?
3. In lesson 37, implement `arrivals` inside `planner.py`. Leave `plan` alone until lesson 39. Run `python3 check_arrivals.py` from this folder to test the scan on its own.
4. In lesson 38, implement `by`. An absent answer should return `None`. A latest departure of minute zero is valid.
5. In lesson 39, pass a fresh list of parent records from `plan` to `arrivals`. Whenever a ride strictly improves a stop's time, save the ride there if the caller supplied a parent list. Follow those records to return an arrival and a list of original trip IDs. Leave the empty journey for identical endpoints in place.
6. In lesson 40, test cancellations and restorations. Every query gets a fresh set of search labels. Preserve the service flags. Run your planner on both files and compare your answers with the supplied ones.

### Check your first scan

For lesson 37 the kit has already sorted the trips by departure and ID. Read each ride's fields by name, for example `ride.origin`. Use `active[ride.id]` to check whether it runs. The helper returns a list indexed by stop number. Keep slot zero unused, store `None` for unreachable stops and leave `parent` at its default for now. The separate stdin exercise prints `-1` for an unreachable stop.

On `morning.txt`, start at stop 1 at minute 485. The first five stop times should be `485 505 512 520 527`. With trip 2 closed, the local arrives at stop 2 at 510, missing the departure to stop 3. It still catches the ride to stop 4 at 510. Predict the remaining arrivals before checking. The script also tests a rider ready at 495 and another at 496. A single minute makes the difference between catching the express and missing every departure.

To try the all-open case with a standalone lesson 37 program in any language, replace the first line of `morning.txt` in a copy with `5 8 1 485`. Keep the eight ride rows and remove the command lines. Compare the printed times with the five numbers above.

### Run the complete planner

The starter parses the file, keeps IDs stable, applies closures and formats results. Until you implement `plan` and `by`, it reports no journey for distinct stops. In a POSIX shell you can run the following commands. With another language, substitute your own executable for `python3 planner.py`. Windows users can run the redirection examples in Command Prompt.

```sh
python3 planner.py < morning.txt > my-morning.txt
python3 replay.py morning.txt my-morning.txt
python3 planner.py < overnight.txt > my-overnight.txt
python3 replay.py overnight.txt my-overnight.txt
```

The offline workbook includes `algorithms.py`. If you downloaded just the kit, get the checker from the lesson page and place it next to your planner. Run `python3 algorithms.py 40 python3 planner.py`. For a compiled planner, use `python3 algorithms.py 40 ./planner` on macOS or Linux. Each input starts a fresh program. Only your printed answer is checked.

## Input and output

The first line contains `n m q`, the number of stops, trips and commands. Use 1–5000 stops, 0–20000 trips and 1–200 commands. The next `m` lines each give `origin destination departure arrival`. Stop IDs start at 1. Trip IDs are the original row positions starting at 1, before sorting. All clock values are integer minutes from 0 to 1000000000. A ride must arrive strictly after it leaves. Waiting is free. An arrival at the exact minute of another departure permits that connection.

The final `q` lines each contain one command. Include at least one question.

| Command | Required behaviour |
| --- | --- |
| `PLAN s t ready` | Print the earliest arrival, number of rides and original trip IDs in travel order on one line. |
| `BY s t deadline` | Print the latest start minute that still allows arrival by the deadline. |
| `CLOSE id` | Disable one trip until restored. Print nothing. |
| `OPEN id` | Enable that trip. Print nothing. |

Initially all services run. Repeating an update has no additional effect. Print `-1` alone for an impossible question. For a trip to the same stop, PLAN prints the ready minute followed by `0` and BY prints the deadline.

The PLAN tie rule is operational. Scan by increasing departure minute, then by increasing original ID. A matching arrival time leaves the first recorded predecessor in place. This makes a printed itinerary reproducible. It can select a route with more transfers than another equally fast route.

## Test beyond the samples

```sh
python3 generate.py 17 > network.txt
python3 planner.py < network.txt > my-network.txt
python3 replay.py network.txt my-network.txt
python3 oracle.py network.txt
```

The generator creates a small case with twelve rides. Keep the seed and the generated file when you find a bug. The replay program reads text and never runs your solution. It checks the origin, time, service status and destination of every reported ride. It also prints the wait and travel totals.

For maps of at most 12 trips, `oracle.py` exhaustively enumerates possible journeys and `replay.py` compares every printed answer. It uses a different strategy from the scalable planner. For larger maps the replay checks only reported PLAN itineraries. It cannot establish optimality, unreachable destinations or BY feasibility on those larger maps.

If you want to understand the oracle, inspect how it compares journeys backward. An earliest arrival wins. Among equal arrivals the last trip appearing first in scan order wins. When two paths use that same final trip, compare their prefixes by the same rule. This recreates the planner’s predecessor choices without relying on a forward scan.

## Experiments

- Increase trip 2’s morning arrival by one minute. The connection to trip 3 should fail. Determine what remains possible.
- Swap two rows with the same departure and arrival. Update any commands referring to their IDs. The numeric arrival should remain the same, although the selected ID may change.
- Try two stops with no trips and ready minute zero. Compare a journey from 1 to 2 with staying at 1.
- In a separate timetable give stop 2 just one outgoing ride to 1 and no incoming rides. Try both directions while it runs. Close the ride twice and ask again. The second closure should leave both journeys impossible.
- Run `python3 -m unittest -v test_kit` to check the examples, parser and replay tool. These kit tests do not grade your planner.

## Advanced project · Four ways to the harbor

After lesson 40, open `CHOICES.md`. Decide how much time a transfer saves, implement a planner that keeps several useful journeys, and compare two algorithms with an exhaustive checker. Try `choices.txt` in the timetable lab by selecting **Four ways to the harbor** and opening **Compare journeys** in PLAN mode.
