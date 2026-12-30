# Before the timetable

These seven small projects share a fictional network. Use them between units to turn standalone programs into reusable functions. The first four test inputs appear below. The last three build on `morning.txt` and `stops.csv`. These projects are for your own experiments and do not affect course progress.

## 1. Report a morning run

Read `stops.csv`. The first row contains field names. Each remaining row gives the stop ID, its name, the number leaving and the number boarding. A single bus starts empty and visits the stops in ID order. Keep a prefix table of boarding counts and compute loads after each stop. Report the first peak, total boardings at stops 2 through 4 inclusive and the smallest capacity required for the run.

Python’s standard CSV reader can turn the file into named records. Other languages can read the simple comma-separated rows directly.

```python
import csv

with open("stops.csv", newline="", encoding="utf-8") as stream:
    stops = list(csv.DictReader(stream))
print([(row["name"], int(row["on"])) for row in stops])
```

Check your report against the loads 8, 11, 7, 10 and 3. The first peak is at oldmill, the middle range has 11 boardings and the bus needs room for 11 people. Add a stop where everybody leaves and verify that the earlier record survives.

## 2. Run the depot

Use a queue of capacity three for arriving vehicles and a separate service order for vehicles that have left the queue. In this experiment `GO` appends the dispatched ID to the service order, `MOVE x a` moves an ID already in that order immediately after ID `a`, and `UNDO` reverses only the most recent move.

```text
JOIN 2
JOIN 5
JOIN 7
GO
JOIN 8
GO
GO
GO
MOVE 8 2
MOVE 7 2
UNDO
```

Check that the queue wraps around and finishes empty. The order immediately before the moves is 2, 5, 7, 8. After the undo it should be 2, 8, 5, 7. Store the removed node’s former predecessor for each move. Why can an insertion immediately after the same predecessor be awkward if you save the successor before detaching?

## 3. Schedule repairs

These half-open time intervals describe five repairs in input order.

```text
5
0 4
2 5
5 8
4 7
7 10
```

Feed a copy to each of lessons 13, 14 and 15. The one-bay schedule accepts jobs 1, 4, 5. Every job can fit with two bays. The peak lasts six minutes, and the deterministic assignments in input order are 1, 2, 2, 1, 1. Write a little renderer using one character per minute and a dot for an unused minute. Bay 1 should read `1111444555` and bay 2 should read `..222333..`.

Now extend job 2 by one minute. Inspect the moment when your assignment first needs another bay.

## 4. Index the directory

Read each name from `stops.csv` into a trie. Store the boarding counts from the same rows in both of your editable indexes. Search for the prefix `ri` and print the matching names with their current counts. The directory should include ridge and riverpark.

Next apply these operations to the counts, converting absolute values to deltas or the other way around as necessary for each index.

```text
SET 3 5
SET 5 6
MIN 2 5
SUM 2 5
```

The lowest count is 5 at stop 2. Stop 3 ties it, and the total over the range is 22. The name index must still return the same IDs. Rebuild the prefix table once to cross-check the sum.

## 5. Map the service

Read only the trip records in `morning.txt`. The first line says how many stops, trips and commands the file contains. For this project, ignore departures and arrivals and treat every listed trip as a directed edge. Collapse duplicate destinations.

Find the fewest rides from stop 1 to stop 5. The path 1, 4, 5 has two rides. Count the number of distinct stops reachable from 5 including itself. The answer is one. Now reinterpret the same edges as undirected roads for emergency crews. Starting depots 1 and 5 should give distance labels 0, 1, 2, 1, 0. Verify that stop 3 chooses depot 1 even when depot 5 is supplied first.

## 6. Price a network

Recover trip durations by subtracting each departure minute from its arrival minute. Collapse parallel trips to the shortest duration for each direction. Treat that static time as a ride cost in one model. In a second model treat each link as undirected and give it a construction cost equal to its duration.

The cheapest static journey from 1 to 5 takes 32 minutes along 1, 2, 3, 4, 5. The cheapest connecting tree also costs 32. The equal values are coincidental. Add one extra link from 1 to 5 costing 12 in both models. The quickest journey now takes 12, but the cheapest tree still costs 32. Prove why replacing any existing tree edge with the new link would increase construction cost.

## 7. Plan a work week

An inspector must visit on days 1, 3, 4, 7, 8, 14 and 32. Tickets for 1, 7 and 30 days cost 3, 8 and 19. Find an optimal calendar and compare it against buying every day separately.

The first four dates fit a seven-day pass. Days 8 and 14 cost six together as single tickets, and day 32 costs three. The optimum is 17. Buying only singles costs 21. Look for another equally good choice of pass dates. For a lower bound, observe that no seven-day pass covers five of these visits.

For a separate route-comparison report, compare the fewest-ride path and the fastest static path from project 6 before adding the extra link. The longest common subsequence contains stops 1, 4 and 5. Decide which route you would recommend to someone with heavy luggage and which additional measurements you need.

## Continue to the planner

Open `README.md` and start with the replay. The published morning timetable changes the apparent 32-minute journey. Someone ready at 08:05 must wait ten minutes to take the express and arrives at 08:47. The remaining lessons teach the search that explains those waits.
