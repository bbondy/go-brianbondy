# Build a transit planner

Use this kit with Algorithms and Data Structures. The project takes place on a small fictional transit network. All times and routes are original examples. The text files work with any programming language. The helper scripts require Python 3.9 or newer and use the standard library.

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
3. In lesson 37, fill in arrival times in `plan` inside `planner.py`. Run the program from this folder so `timetable.py` is available. The starter already parses the file, keeps IDs stable, handles changes and formats results. It returns no route for distinct stops until you write the searches.
4. In lesson 38, implement `by`. An absent answer should return `None`. A latest departure of minute zero is valid.
5. In lesson 39, extend `plan` to return an arrival and a list of original trip IDs. Use a strict improvement test. The file contains a working example of the empty journey for identical endpoints.
6. In lesson 40, test cancellations and restorations. Every query gets a fresh set of search labels. Preserve the service flags. Run your planner on both files and compare your answers with the supplied ones.

In a POSIX shell you can run the following commands. With another language, substitute your own executable for `python3 planner.py`. Windows users can run the redirection examples in Command Prompt.

```sh
python3 planner.py < morning.txt > my-morning.txt
python3 replay.py morning.txt my-morning.txt
python3 planner.py < overnight.txt > my-overnight.txt
python3 replay.py overnight.txt my-overnight.txt
```

The course checker is a separate download from the lesson page. Once you finish, place `algorithms.py` next to your planner and run `python3 algorithms.py 40 python3 planner.py`. For a compiled planner, use `python3 algorithms.py 40 ./planner` on macOS or Linux. Each input starts a fresh program. Only your printed answer is checked.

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
- Record a case with an empty network, a zero-minute ready time, a repeated closure and a destination that has only outgoing trips.
- Run `python3 -m unittest -v test_kit` to check the examples, parser and replay tool. These kit tests do not grade your planner.
