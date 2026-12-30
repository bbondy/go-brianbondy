# Chart workshop · The lock keeper

A ferry crosses a stone ridge each night to collect a spark. The keeper has wired the only gate to open for an empty hull. The pilot gets across, picks up the spark and sees the gate slam shut. Can you repair the crossing with one new gate? Can you then build a harbour that rewards a pilot for spotting a shortcut?

Your project is a small playable level, a failing version that teaches something about it, and a pair of recorded routes. You’ll check your design at three scales. Inspect individual tiles, prove each destination reachable and run the ferry through the real game clock.

Open **Ember Ferry → Chart workshop** on the course site to start right away. For your own cabinet, follow [README.md](README.md). Lessons 25–30 build the editor rules and planner. Finish all thirty rules before testing flights in the kit. Run terminal commands from this folder with Node.js 18 or newer.

## 1. Learn the board in one short crossing

Choose **New chart**. The only tile so far is a cyan home ring at (1, 3). Place an ember at (8, 3). Count the gaps between centres, including the final step onto the ember. Expect seven moves each way. Choose **Test flight**, then **Launch**. The ferry starts at home with three hulls. Fly right, brake as you approach the light, then carry it left. Return with **Edit chart**.

The first number in a coordinate is the column, from 0 to 15. The second is the row, from 0 at the top to 7 at the bottom. Tap a tile, drag Stone or Sky for a line, or open **Paint by coordinates** to choose an exact spot on a small screen. With the board focused, arrows move the white cursor. Space or Enter paints. Delete clears. An entire drag counts as one change for Undo. Redo brings the change back.

| Key | Brush | Job |
| --- | --- | --- |
| 1 | Sky `.` | Clear a tile |
| 2 | Stone `#` | Block either kind of ferry |
| 3 | Dock `D` | Move the single home ring |
| 4 | Ember `*` | Give the pilot one delivery |
| 5 | Amber `A` | Admit a loaded ferry |
| 6 | Blue `B` | Admit an empty ferry |

The dock brush moves the ring in one action so it can never strand a player by erasing home. You can replace an ember, so watch the delivery count after moving the dock. The workshop keeps up to 80 changes as you work.

**Check.** Draw a solid column of stone at x = 4. Can a diagonal flight sneak around the top? The screen edge blocks the hull. Expect both legs to fail. Undo the entire column with one click.

## 2. Solve the lock keeper’s puzzle

Choose **Repair puzzle**. You can also open `examples/puzzle.txt`. The wall runs from the top to the bottom at x = 8. Find one way *out* before changing anything.

```text
........#.......
........B.......
........#.......
...D....#...*...
........#.......
........#.......
........#.......
........#.......
```

Turn on **Show distances**. Under **Outward**, look at (12, 3). The cursor should report 13 moves. Count up two tiles to row 1, right nine through the blue gate, then down two. The distance view writes numbers on open sky and preserves symbols on special tiles. Read the number under any symbol by moving the cursor there.

Select **Return**. Why does the whole right bank become unreachable? Both searches start at home. The first search assumes an empty ferry, the second assumes cargo. Each search visits open neighbours one layer at a time, counting one move up, down, left or right. The return search starts at home because every passage works in both directions while the cargo stays fixed. Reverse a path through the loaded map and you have directions home. The blue gate blocks that entire search. A cross marks sky the search could never visit.

**Challenge.** Keep the blue gate and the stone barrier. Choose one stone for an amber gate to minimise the return distance. Before painting, predict the new score in *tile moves*. Try **Find an opening** if you get stuck. It selects a brush and a position, leaving you to make the change.

### Check your reasoning

Nine columns separate the ember and dock. The handiest gate sits on their shared row at (8, 3). This achieves the lower bound of nine steps home. The round trip is now 13 + 9 = 22 moves. Switch off distances to inspect one path for each leg. Compare your rows with `examples/sluice.txt`.

Why keep a gap around a gate? Picking up or delivering cargo can close it during motion. The workshop requires a gate to sit outside the 3 × 3 square centred on every dock and ember. Test this by painting a gate at (11, 2). It touches (12, 3) diagonally. One step left to (10, 2) would be legal instead. A structural error stops planning until you fix it.

**Break it again.** Turn (8, 3) into open sky. The patrol-free crossing now takes nine steps each way. Launch it. Is there any reason for a player to discover the blue gate? A shorter map can teach less. Undo the change before the next experiment.

## 3. Account for every tick

On the repaired map, choose **Replay planned flight**. Test pilot receives a copy of the current chart and a line of commands. Press **Watch replay**. Click an event to jump to it, then **Previous tick** to inspect the instant before it happened.

You can run the same experiments locally. The first command deliberately fails. The second prints a planned tape and tests it. The third supplies a different tape.

```sh
node chart.js examples/puzzle.txt
node chart.js examples/sluice.txt
node chart.js examples/sluice.txt R9 L9
```

| Tape on the repaired map | First pickup | Outcome |
| --- | ---: | --- |
| `R9 L9` | — | Blocked on R9, detected at tick 79 |
| `U2 R9 D2 L9` | 118 | Delivered at tick 197 for 210 points |
| `U2 R4 R5 D2 L9` | 125 | Delivered at tick 204 for 205 points |

The blocked tape aims through the amber gate with an empty ferry. Test pilot checks the requested endpoint at the end of the command, so the obstruction happened earlier than tick 79. Scrub backwards to find where the velocity first drops to zero.

The other two tapes both cover 22 tiles. A pilot command of length `n` takes `8 × n + 7` ticks, including braking and settling at the next centre. The final delivery ends play seven ticks early. For the four-command route the clock reads `8 × 22 + 7 × 3 = 197`. Splitting the straight section charges another seven ticks. At 50 ticks per second that crosses a scoring boundary. Three full seconds leave 35 speed points, four leave 30. Each flight earns 100 for the delivery and 75 for three surviving hulls.

**Find the pickup.** A tile spans 48 quarter pixels. The light at (12, 3) sits at (600, 168) in simulation units. On the four-command route, the ferry’s centre at tick 117 is (600, 147). At tick 118 it is (600, 153). Its distance falls from 21 to 15, inside the contact radius of 16. The hull keeps moving until tick 125. Cargo affects which gates are solid on the next movement, well before the ferry comes to rest.

## 4. Beat the planner

Move the amber gate one row down to (8, 4), replacing its old position with stone. Now both gates demand a detour. Predict the length and test the automatic tape. Can you beat it without reducing the distance travelled?

The planner uses a fixed tie break to trace one shortest path. On this map it chooses `U2 R9 D2 L3 D1 L2 U1 L4`. That’s 24 tiles in eight commands and 241 ticks. Sketch a return along row 4. Try the following variations in Test pilot.

1. `U2 R9 D2 D1 L9 U1` settles at the ember, then goes down once more. Only six commands remain, saving 14 ticks.
2. `U2 R9 D3 L9 U1` flies straight through the pickup. Five commands, 220 ticks. It works because the route continues toward open sky after picking up the load.

The second variation exploits a change of state inside a command. Always check such a shortcut against the simulation. Gates can close behind you. The route preview measures grid steps with fixed cargo on each leg. A manual pilot can steer diagonally, brake late or slide along walls. No grid distance can tell you how comfortable a turn will feel.

## 5. Design for two deliveries

Open `examples/twins.txt`. Embers receive IDs in reading order, left to right across each row, starting at 1. Which will the planner visit first?

```sh
node chart.js examples/twins.txt
node chart.js examples/twins.txt R6 L6 D4 U4
```

Ember 2 at (5, 6) is four steps from home at (5, 2). Ember 1 at (11, 2) is six steps away. The planner chooses 2 first, flying `D4 U4 R6 L6`. It banks the lights on ticks 71 and 181. The opposite order also works on this map and scores the same 360 points. Why prefer a nearer ember? If an outward shortest path passed through another light first, that light would have a smaller outward distance. Visiting nearer lights first ensures those crossings have already been collected. A loaded ferry ignores further pickups.

**Try your own design.** Keep a short first delivery entirely on the home bank. Put the second across a wall. Make a single blue gate tempting on the outward leg and hide the return a few rows away. Give the pilot room to line up. Play once with the grid, then again with it off. Record a difficulty you felt in the controls and one change that made the route easier to read.

## 6. Save and test your level

Use **Download chart** while the return is broken, then again after you repair it. Name the files `before.txt` and `harbour.txt` and put them in this folder. **Open chart** loads one file locally. You can also copy the eight rows and paste them under **Edit or paste the eight rows**. A chart is plain UTF-8 text, eight rows of sixteen symbols, with an optional final newline. Windows line endings work. No spaces, titles or Markdown fences belong in the file. The limit is 512 bytes.

Files carry the layout only. Keep flight tapes and times separately. An unsolved map can be saved. An unreadable file leaves your draft intact. Test flight and Test pilot each take a snapshot, so send the map again after a change. The next transfer replaces that copy. Download your work before leaving or reloading the page.

```sh
node chart.js before.txt
node chart.js harbour.txt
node test-workshop.js
```

The first run should flag the blocked leg. The second should get every light home. Exit codes are 0 for success, 1 for a failed check or incomplete flight and 2 for a file or command error. The last command runs five groups of checks, from file parsing through the sixteen-ember limit. Test pilot accepts up to 200 commands, 2,048 characters and 5,000 scheduled ticks. A valid long map can exceed these limits. Manual flight stays available.

**Finish with a regression test.** Open `test-workshop.js`. After the existing tests, add a check against one map you saved. Substitute the tick count and score you observed on its planned route.

```js
const harbour = readChart(readFileSync('harbour.txt', 'utf8'));
expectFinish(harbour, 197, 210);
```

Run the tests again. Change a passage, predict which assertion should fail and check. Keep the two charts, a successful and a failed tape, and your explanation of the design change. If you want to add moving hazards, continue with [Test pilot](PILOT.md). Patrols introduce a new question about each apparently clear tile. At exactly which tick will the ferry arrive?
