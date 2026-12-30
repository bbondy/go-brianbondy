# Test pilot

Build a route finder that plays Ember Ferry. You have the game, a flight recorder and a way to verify your predictions. The missing piece is a program that chooses the inputs.

Use this after finishing the thirty arcade rules. The Algorithms and Data Structures lessons on shortest paths, sets of visited stops, and dynamic programming with bit masks are useful here. Bring Node.js 18 or newer. Everything runs on your own machine.

## 1. Keep a failing run

Open a terminal in the kit directory. Run `node test-flight.js` first. A failing integration test means the engine you are about to use behaves differently from the one this workshop was calibrated on.

A flight tape is a line of commands separated by spaces. `L3` travels left three tiles, `D2` goes down two, and `W10` waits ten ticks. R means right and U means up. Commands begin and end at rest, except that the last drop immediately ends your run.

```sh
node trace.js 1 R11
node trace.js 1 R11 L11
node trace.js 2 R12
```

Keep the incomplete trips as tests. The first trip collects an ember on tick 88 but never comes home. The second run delivers on tick 183. The third runs into a drone on tick 75. A test program reports success only for a complete route with all three hulls intact. Exit codes 0, 1 and 2 mean success, incomplete flight and input error.

In the game, open **Test pilot**. Enter the second chart and try `R12`. Jump to the hit and step back one tick. Before the hit, inspect the two centers with boundaries turned on. Try inserting a wait before the move. How long must you wait to avoid this patrol? A later obstacle can still prevent the route from finishing.

**Deliverable.** Save one successful flight and one failing flight with a written prediction of the first event. Have a second person run your tapes without looking at your predictions.

## 2. Model a move once

The world uses four units per pixel. A tile is 12 pixels, so adjacent centers are 48 units apart. Write a function that returns positions for one move, relative to its start. Check the result against `pulses` in `flight.js` and the `thrust` rule from lesson 9.

Try a rightward move of one tile. The table includes positions after each tick.

| Tick | Key | Velocity | Position |
| --- | --- | ---: | ---: |
| 0 | none | 0 | 0 |
| 1 | R | 1 | 1 |
| 2 | R | 2 | 3 |
| 3 | R | 3 | 6 |
| 4 | R | 4 | 10 |
| 5 | R | 5 | 15 |
| 6 | R | 6 | 21 |
| 7 | R | 6 | 27 |
| 8 | R | 6 | 33 |
| 9 | R | 6 | 39 |
| 10 | none | 4 | 43 |
| 11 | none | 2 | 45 |
| 12 | none | 0 | 45 |
| 13 | R | 1 | 46 |
| 14 | R | 2 | 48 |
| 15 | none | 0 | 48 |

For a flight of `n` tiles, hold the direction for `8n + 1` ticks. The first five advances sum to 15. The remaining `8n − 4` advances each add six. That leaves nine units. The release adds six more and the final two taps add three. The last coast tick stops you exactly at the destination. Total cost is `8n + 7` ticks.

An ember is collected within 16 units of its center. After `8n − 1` ticks the distance is 21. One more tick reduces it to 15. Record pickup or delivery at `8n`. Ordinary moves still need the remaining seven ticks to come to rest. A winning delivery ends the game immediately. This explains why the first chart takes `95 + 88` ticks.

**Deliverable.** Test lengths 1 through 15 in both signs, away from any obstacle. Assert zero final speed, exactly `48n` units of displacement, and the first contact at tick `8n`. Change just the acceleration limit and find the shortest move for which your assertions fail.

## 3. Separate the board from the player

For this project we restrict the pilot to a clear class of moves.

* Start at the dock at rest. Wait one tick, or move north, south, east or west along an unobstructed straight line to another tile center.
* End a move when it reaches any marker (dock or ember), even an already delivered ember. Shorter flights are allowed.
* Stop planning immediately when the last ember reaches the dock. Reject any route that touches a drone, hits a wall or leaves the board.
* Use the four original charts. Your search bound is 5,000 ticks. A route from this planner is a reproducible benchmark. Faster freehand routes with diagonal thrust or turns at speed are possible.

Number tiles from 0 to 127 in reading order. Calculate `row = Math.floor(tile / 16)` and `column = tile % 16`. Scan the chart for D and number the embers from 1 in reading order. Make two adjacency tables, one for empty flights and one for loaded flights. Rock is always solid. A blocks an empty ship and B blocks a loaded one. Trace each direction from each open tile. Stop a ray at a stone, closed gate or outside edge. A marker itself belongs to the ray, but the next tile does not. Add the one-tick wait separately.

The reference charts leave room around every marker. A pickup can switch gate colors before the ship comes to rest, but it cannot close a gate on the last 15 units of this approach. If you allow students to design other maps, make this spacing rule part of validation.

**Deliverable.** List the edges leaving the dock on First light. Confirm that an 11-tile move to the right is present and a 12-tile move to the right is absent. On The switchback, show one edge that exists empty and one that exists only when loaded.


## 4. A moving obstacle adds a clock

For a vertical patrol, first calculate the horizontal separation from its rail. If this separation is 32 units or more, there is no collision. The two half-widths sum to 32, and rectangles sharing an edge do not overlap. Otherwise check the vertical separation. A hit requires it to be strictly less than 24. Evaluate **after** the ship and the patrol have moved for that tick. This applies to waits as well.

One rail spans rows 1 through 6. The one-way distance between the two centers is `5 × 48 = 240`. A full round trip is 480 units. A speed of three repeats after 160 ticks and a speed of four repeats after 120. When both are present, the first simultaneous repetition is at tick 480.

For general integer speed, solve `speed × period = 0 mod round_trip`. Divide by the greatest common divisor to get the smallest positive period. Combine independent periods with their least common multiple. The initial offsets affect the positions along the rails but leave these periods unchanged.

For every possible phase at the start of a move, simulate the motion. Store how many ticks are safe before the first hit. If a collision occurs on the tenth tick, the count is nine. This lets you share a single motion table between routes carrying different embers. It also lets you accept a final delivery that finishes before the whole braking sequence.

**Deliverable.** Print the four periods. Expect 1, 160, 120 and 480. Move the starting clock forward by one full period and confirm that your program makes the same collision predictions at every tick of the same flight.

## 5. Which visits are different?

Use a search state with four fields.

| Field | Meaning | Example |
| --- | --- | --- |
| Tile | Center at which the ship is resting | 49 |
| Held | 0 or the ID of the ember aboard | 2 |
| Bank | A bit for each delivered ember | 5 represents IDs 1 and 3 |
| Phase | Current tick modulo patrol period | 119 |

Two routes reaching exactly this state have the same possible continuations. Both begin the next move at zero speed. They see the same active gates, remaining cargo and future drone motion. Score and trip time affect points but do not change legal moves. Keeping only the earlier visit is sound **for minimizing time**. If the goal becomes maximizing points, reconsider what information the state must carry.

Try a small graph on paper. The dock reaches A in 45 ticks or B in 15. B reaches A in another 15. Labeling A permanently as soon as you discover it would miss the faster route through B. Instead, settle a state only when it is taken from the queue at its best known time. Every edge has positive cost. A hypothetical improvement coming from a still-later queue entry would require travelling backward in time.

Implement Dijkstra’s algorithm. A heap works, or keep one bucket per integer arrival time from 0 through 5,000. For each shorter route, save the previous state and the chosen move. The first settled state containing all delivered embers is the finish. Follow predecessor pointers backward, reverse the list, and merge adjacent one-tick waits. Test your result with `node trace.js`.

**Deliverable.** Your program should print a tape as well as a predicted finish time. Start with First light. Add gates before adding drones. Confirm a predicted time by replaying the tape against the real update function, which includes the collision checks your planner modeled.

## 6. Measure the result

These benchmarks assume a start at tick 0. They describe the restricted pilot in section 3. Several equally short flights can exist. Use the time and the actual simulator to check a new route.

| Chart | Patrol period | Reference ticks | Reference score |
| --- | ---: | ---: | ---: |
| First light | 1 | 183 | 210 |
| Cinder bridge | 160 | 513 | 330 |
| The switchback | 120 | 651 | 315 |
| Twilight locks | 480 | 1,039 | 430 |

Compare with the recorded flights in `test-flight.js`. Which chart saves the most ticks? Does it save enough to change the bonus? Test the hypothesis that the fastest flight must also collect the highest score.

When you have a working attempt, read the reference implementation in `planner.js` and run `node solve.js`. The script uses a compact integer key for states, typed arrays for distances and predecessors, and one queue bucket per possible tick. It verifies each route with the actual game.

## Extension · What if the launch is delayed?

Start the patrol clock at each phase while leaving the ferry at the dock. The starting offset costs no flight time. For each phase, plan again and replay with that same offset. A full sweep of the four charts requires 761 start phases. Record the minimum, maximum and a pair of phases that produce them.

For Twilight locks a start at patrol tick 7 allows a 1,032-tick reference flight. Starting at tick 24 takes 1,065 ticks. The difference is 33 ticks, or 0.66 seconds at 50 ticks per second. Investigate which crossing makes the two flights diverge. The optional assertion suite `node verify-phases.js` checks every phase. It takes longer than `node solve.js`.

For a harder project, reverse the edges of the time-expanded graph. Start from all finished states at distance zero and work backward. One pass can answer every possible departure phase. Keep the final approach cost separate from a normal arrival at rest. Test your implementation against all 761 results before timing it.
