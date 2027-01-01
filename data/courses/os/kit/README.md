# Harbor · Build an Operating System

Build a teaching kernel in 30 functions. Harbor interprets lists of instruction pairs on one simulated CPU. Guests have no access to the host filesystem, clock or devices. All state begins afresh on every run.

## One project from the start

Use Python 3.9 or newer. No packages are needed. Open a terminal in the extracted folder. The commands below use `python3` in a Unix shell. In Windows Command Prompt use `py` in its place. For PowerShell input redirection use `Get-Content lessons/01/sample.txt | py run.py 1`.

1. Read the lesson. Open `rules.py` and replace the corresponding `raise NotImplementedError` with your implementation. Keep the signature and previous functions. Return values from these functions. The wrapper in `run.py` reads JSON and prints the returned value.
2. Run `python3 run.py 1 < lessons/01/sample.txt`. Compare against `lessons/01/expected.txt`. If you use the standalone lesson starter instead, copy just your function into `rules.py`. Leave the standalone terminal wrapper out of the kit.
3. Try `python3 tests.py --through 1`. Increase the lesson number as you go. The local checks are cumulative. A failed check prints the first input that needs investigation. The checks also look for accidental shared state and a missing in-place update.
4. For optional practice use `python3 practice.py 1 --seed 17 --count 8 -- python3 run.py 1`. Change both lesson numbers together. The separate model in `extra_cases.py` produces expected results. It contains spoilers if you read ahead.
5. For course progress, download the course checker into this folder. Run `python3 os.py 1 python3 run.py 1` with the two matching lesson numbers and follow its directions. The examples, replay and practice tools do not mark anything complete.

The kit includes a sample and two focused tests per lesson in `examples.json`. The larger checker is separate. Each case starts with fresh state. Your helper functions can edit lists that belong to the current run. Keep mutable state out of module globals.

## Milestones

### 1 · Boot

After lesson 5 run `python3 tests.py 1`. Save the following as `count.txt` and run `python3 run.py 5 < count.txt`.

```json
[12,[["SET",3],["OUT",0],["ADD",-1],["JNZ",1],["EXIT",0]]]
```

OUT should fire at ticks 1, 4 and 7. EXIT should use tick 10. Try a budget of 10. Why is the log unchanged? The tenth attempt is the JNZ at tick 9. All output is already recorded, yet EXIT has no tick left.

### 2 · Share the CPU

After lesson 10 run `python3 tests.py 2`. Try this as input to `python3 run.py 10`. When typing JSON interactively end input with Ctrl+D on a fresh line, or Ctrl+Z and Enter on Windows.

```json
[1,10,[[["SLEEP",1],["OUT",0],["EXIT",0]],[["SET",5],["OUT",0],["EXIT",0]]]]
```

List who owns each tick on paper. Change only the first number to 2. With a longer slice the second guest can print before the awakened guest.

### 3 · Memory pressure

After lesson 15 run `python3 tests.py 3`. Feed this to `python3 run.py 14`.

```json
[[[-1,-1,-1,-1],[-1,-1,-1,-1]],[7,7,7,7],0,61,"STORE",9]
```

Pass the new tables and RAM into a second call with PID 1, byte 0, LOAD and address 9. Expect FULL. Reclaim PID 0 through lesson 15 and retry. The new owner should read zero. Check the other three bytes too.

### 4 · The ledger

After lesson 20 run `python3 tests.py 4`. Try this with lesson 20.

```json
[2,[[0,"OPEN",0,0],[1,"OPEN",0,0],[0,"WRITE",0,13],[1,"WRITE",0,6]]]
```

Both writers start at position 0. The file ends with just 6. Insert `[1,"SEEK",1,0]` immediately before the second WRITE. Both bytes should survive.

### 5 · Blocking

After lesson 25 run `python3 tests.py 5`. Try this input with lesson 25.

```json
[4,12,[[["RECV",0],["OUT",0],["EXIT",0]],[["SET",7],["SEND",0],["RECV",0],["EXIT",0]]]]
```

A successful SEND wakes the reader, but the sender still has time to take the byte itself. Expect DEADLOCK after the reader tries again. Try q = 2. The first reader should print 7. Which PID is blocked now?

### 6 · Boot complete programs

After lesson 28 try `python3 replay.py programs/gates.json`. Replay runs your simulator from boot with increasing budgets and checks memory ownership at every boundary. This simple technique does extra work in exchange for a timeline without any instrumentation inside your kernel.

After lesson 30 run the whole suite and a complete report.

```sh
python3 tests.py 6
python3 run.py 30 < programs/gates.json
python3 replay.py programs/race.json
python3 replay.py programs/race.json --quantum 4
python3 replay.py programs/pressure.json --frames 2
```

The last report from lesson 30 is `[reason,events,[idle,switches,rows],files,pipe,freeFrames]`. Every event is `[tick,pid,byte]`. A row is `[state,attempts,firstTick,lastTick]`. A missing first or last time is −1.

## Workloads to change

Each file in `programs` is a full boot image for lessons 28 and 30. The first three entries give the quantum (1–4), number of frames (1–6) and budget (1–80). The last entry lists one to four programs. Each contains zero to 32 pairs `[name,n]` with n from −300 to 300. SLEEP requires 1–8. Use 0 whenever the operand is ignored.

| Workload | Observation | Experiment |
| --- | --- | --- |
| countdown | One guest prints 3, 2, 1. | Increase the start value until the budget stops it. |
| alarms | A wake competes with an expiring slice. | Raise q and predict the first display event. |
| gates | PID 0 waits and prints 9 at tick 5. | Start the producer first. Does the reader still block? |
| race | File 0 holds 9 with q = 1 and 2 with q = 4. | Make the second writer wait for a SEND from the first. |
| pressure | A sleeping process keeps the only frame. | Give the machine two frames. The second guest now reads zero. |
| stranded | A blocked sender still holds a private frame. | Add a reader. How many bytes remain after the last exit? |
| receipt | A writer gets a length from one guest. A third guest prints 3, 2, 1. | Replace the delay with an explicit completion signal on a separate channel in your own extension. |

## Final design challenge

A timer is a fragile way to coordinate the three guests in receipt. Keep the same single pipe. Let the producer send a count to the writer. Arrange for the reader to run first, yet guarantee it cannot steal the count. One route is to move the initial count into the writer's program and use only two guests. Keep the completion byte and wait for it before any READ. Another is to use the single shared file as an explicit ready flag with repeated reads and yields. Decide how to handle an empty file and a real zero. For each design test all four quanta and inspect the first differing tick. Aim for the same output bytes at every quantum, even when their timestamps change.

The replay tool expects valid course-format workloads and your own Python rules. It runs the teaching model locally. Use a fresh copy of an example when experimenting so you can compare with its original trace.
