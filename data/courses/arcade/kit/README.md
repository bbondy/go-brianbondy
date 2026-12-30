# Ember Ferry

Build a little arcade game in thirty lessons. Each exercise supplies one rule used by this cabinet. The finished game runs in a browser and the command-line tools use Node.js. You need no packages, external graphics or network connection.

## Run your copy

1. Extract the whole ZIP. Keep the files together.
2. Open a terminal in the extracted folder. Start a local server with `python3 -m http.server 8000 --bind 127.0.0.1`. On Windows you can use `py -m http.server 8000 --bind 127.0.0.1`.
3. Visit [your local game](http://127.0.0.1:8000/) in a current browser. Keep the terminal open while playing. Use Ctrl+C there when finished.

This folder uses JavaScript modules. Opening the HTML file directly from a file manager may prevent the browser from loading them. If port 8000 is occupied, change the port in both the command and the address.

**A fresh kit shows a partial picture.** Open the course’s Ember Ferry tab for the complete game. Here your own functions make the sky come to life. When you change a rule, save the file and reload the page.

## Finish one lesson

Open `rules.js` in a text editor. Replace the function in the matching numbered slot. Keep its name, arguments and place in the export list. The page supplies ordinary arrays, strings and numbers to your rule. Return a value and leave the inputs alone. The cabinet handles drawing, timing and player controls.

If you start from a standalone solution, copy only the function above `// Run one case`. The lines below that comment are the Node adapter. Including them in `rules.js` would try to read a terminal every time the game loaded.

Use a second terminal to check your edited function. On macOS, Linux or PowerShell, try

```sh
echo '[4,1,12]' | node run.js 1
```

In Windows Command Prompt use `echo [4,1,12] | node run.js 1`. Once the first lesson works the output is `[54,18]`. The initial stub prints `[0,0]`. You can also run `node run.js 1` and paste one case. End the input with Ctrl+D on a fresh line on macOS or Linux, or Ctrl+Z then Enter on Windows.

Download `arcade.py` once from the course checker and save it in this folder. To check lesson 1 and then lesson 7, run

```sh
python3 arcade.py 1 node run.js 1
python3 arcade.py 7 node run.js 7
```

The first number picks the test cases. The second picks your function. Use `py` in place of `python3` on Windows if needed. A passing run prints a code for the lesson page. Your program stays on your computer. Other programming languages can also solve the exercises by reading one JSON array and printing one compact JSON value. The browser kit itself uses JavaScript.

## Flight manual

Press Launch. Use the arrow keys or WASD, or hold the touch controls. Hold two directions together to fly diagonally. The white ferry accelerates while you steer and brakes when you release the control. Slow down just before a turn.

1. Pick up a gold ember by flying close to its centre.
2. Carry it to the cyan home ring. The white ferry can carry one light at a time.
3. Watch the shutters. An empty ferry can pass through blue B gates. A loaded ferry can pass through amber A gates. Solid bars block flight. Dotted edges mean the shutter is open.
4. Dodge red drones. A hit sends you home and puts any carried ember back where you found it. You keep banked deliveries. After a hit, the cyan shield lasts 75 ticks if you have a hull left.
5. Deliver all the lights in each of the four charts. Next chart keeps your score and surviving hulls. Reset and the chart picker start a fresh run on the chosen chart.

Every delivery earns 100 points, plus up to 50 for speed. Each complete second of the trip reduces the speed bonus by five. The final delivery on a chart adds 25 per surviving hull. A crash keeps the trip timer running.

With the playfield focused, Space launches or pauses and Escape pauses. While paused, tap a direction for one tick of thrust. Press Step to coast, even if you’re holding a direction. Turn on Grid, Hitboxes and Flight instruments to study a near miss. Last input shows the direction mask applied on the most recent tick. Last trip keeps the length of the most recent delivery while Trip starts again at zero. Positions are in quarter pixels. A tick is 20 milliseconds. Fewer effects turns off the pulse, sparks and trail.

## Build milestones

| Lessons | What to look for |
| --- | --- |
| 1–6 | Your ferry sits on the cyan ring. Islands have continuous borders and the ember bobs as you step. |
| 7–12 | Time advances, controls work, and the ferry slides along a screen edge. Interior stones are still scenery. |
| 13–18 | The ferry stops at solid walls. An ember can be picked up and banked. The gates swap on the return trip. |
| 19–24 | Patrols move, crashes consume hulls, points accumulate and finishing a chart opens the next one. |
| 25–30 | The workshop can edit charts, diagnose impossible trips and preview routes before a test flight. |

Check a partial build with `node test-flight.js 9` after installing rules 1–9. Change the number to 10, 18, 20, 21 or 22 as you reach each of those lessons. Each run repeats the earlier checks. For example, lesson 20 tests a protected contact with a supplied shield value. Lesson 21 flies into a drone to test how the shield actually starts and expires.

## Workshop

Open **Chart workshop** below the game. Start with **Repair puzzle** or **New chart**. Choose a brush and tap a tile. Drag Stone or Sky to draw lines. With the board focused, arrows move, Space paints and keys 1–6 choose brushes. On a narrow screen, use **Paint by coordinates**.

Compare **Outward** and **Return** using **Show distances**. The planner counts steps along the grid. Workshop charts have no patrols. **Test flight** loads a copy into the game. Press **Launch** to fly it. **Replay planned flight** sends a copy to Test pilot for a tick-by-tick check.

**Download chart** before leaving or reloading, even if the level is unsolved. **Open chart** reads eight rows of sixteen symbols from a local text file. You can also paste those rows into the text editor.

Follow [The lock keeper](LEVELS.md) to repair a broken crossing, design a two-delivery harbour and beat the route planner. Once all thirty rules work, use Node.js 18 or newer to verify a map and run the workshop tests.

```sh
node chart.js examples/sluice.txt
node test-workshop.js
```

## Test the finished cabinet

Once the course rules are in place, run `node test-flight.js`. This optional integration test replays a sequence of real inputs through four charts. It checks delivery timing, an intentional string of crashes and the workshop’s route diagnostics. The successful campaign reaches 1,285 points. Tests assume the original charts and tuning. Keep a passing copy before changing the game design.

To read the engine, start at `tick` in `cabinet.js`. It calls the movement rules, samples contacts, chooses one event and updates the pilot. The renderer reads that state. `planChart` builds the routes for the editor in `workshop.js`. `createCabinet` handles browser events and the clock. `lab.css` gives the controls their layout.

## Build a test pilot

Read [PILOT.md](PILOT.md) after completing the game. Design a controller that flies an entire route without a hit. Try the command `node trace.js 1 R11 L11` and expect delivery at tick 183. Open Test pilot below the game to replay a route and inspect the state before any event.

## Try a new mechanic

Give the ferry a heavier load. Make its straight-line speed limit 5 while loaded and 6 while empty. On a fresh copy of the first chart, measure the difference in return time and bonus points. Play the last chart and check whether the patrol windows still feel fair. The original replay now targets the old handling, so design a new input tape for the changed ship.
