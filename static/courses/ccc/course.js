const C = {
  "title": "C++ to the CCC",
  "version": "3.0",
  "language": "C++17",
  "guide": [
    [
      "A session that fits",
      "Start with one problem. Read the description, cover the sample output and predict it on paper. Write one sentence about your plan. Write your program in any language. C++17 examples are available if you need them. Run the sample and invent one case of your own. Finish by answering the reflection question aloud."
    ],
    [
      "When you get stuck",
      "Trace one tiny input in a table. Give each variable a column and each loop iteration a row. If you need syntax, open C++ background knowledge and try the separate example. If you need a nudge on the problem, select Reveal hint. Try the problem again before opening Why the solution works. When you’re ready to compare your code, select Reveal solution. Some problems also have a Reveal alternate solution button below the first program."
    ],
    [
      "How to set your pace",
      "Try the relay, train and booklet problems. After solving each one, find the smallest input on which a plausible shortcut would fail. If a set is easy, try its fifth problem and keep moving. At 18 you can already handle the shortest-route part of S1. You can skip 19–20 for now and start loops at 21. Revisit the stretch problems after a break."
    ],
    [
      "Read the contract",
      "Underline what is given and circle what must be printed. In this course, integer inputs separated by spaces or newlines work with cin. Print only the requested values. Match words, capital letters, spaces and line breaks. A sample illustrates the rules. Passing it alone does not prove correctness."
    ],
    [
      "Use the limits",
      "Big O describes how the amount of work grows as the input grows. Count the expensive step first. A loop through N items is linear. Two separate passes are still linear. A full pass inside each iteration of another pass is quadratic. When N doubles, that can mean four times the work."
    ],
    [
      "Prove it to yourself",
      "For a loop, say what a variable means after every round. For a greedy choice, explain why a different choice cannot beat it. For a minimum, show both that your answer is achievable and that anything smaller is impossible. Try to break your explanation with a counterexample."
    ],
    [
      "Contest rehearsal",
      "Attempt the five practice problems in any order. Try a first round of 45 minutes for P1–P3 and another of 60 minutes for P4–P5. These are suggested practice times. Read every scoring group and bank small cases first. The mock uses original problems and its own 75-point scheme."
    ],
    [
      "What this covers",
      "Problems 31 and 32 target the full rules of the uploaded 2026 S1 and J5/S2. Problems 33–35 train selected parts of S3, S4 and S5. Unknown cards, optimal gem placement and the general fence budget remain beyond this course. This is an independent practice course."
    ]
  ],
  "complexity": [
    [
      "O(1)",
      "Compare two routes",
      "A fixed number of steps"
    ],
    [
      "O(log N)",
      "Binary search",
      "About 17 halvings at 100000"
    ],
    [
      "O(N)",
      "Scan once",
      "100000 visits"
    ],
    [
      "O(N log N)",
      "Sort",
      "Roughly 1.7 million units of work"
    ],
    [
      "O(N²)",
      "Visit every ordered pair",
      "10 billion pairs"
    ],
    [
      "O(2ᴺ)",
      "Try every subset",
      "Already 1048576 subsets at N = 20"
    ]
  ],
  "units": [
    {
      "id": 1,
      "title": "The best choice",
      "focus": "01 · Decisions",
      "goal": "Use arithmetic and comparisons to find the fastest time, calculate a train’s arrival or choose the cheapest tickets.",
      "exit": "Find a case where a reasonable first guess gives the wrong answer."
    },
    {
      "id": 2,
      "title": "Who’s ahead?",
      "focus": "02 · Records",
      "goal": "Process results as they arrive. Work out which details you can forget and which you will need later.",
      "exit": "Explain the difference between a personal record, an improvement and a second-place finish."
    },
    {
      "id": 3,
      "title": "Hidden patterns",
      "focus": "03 · Ordering",
      "goal": "Settle a tied vote, find the closest finish and decide which loss to overturn.",
      "exit": "Name a problem where reordering the input helps and one where it destroys the answer."
    },
    {
      "id": 4,
      "title": "What’s possible?",
      "focus": "04 · Reasoning",
      "goal": "Find a rule that decides whether a target can be reached. Then prove that a shorter route cannot exist.",
      "exit": "Give one necessary condition and explain whether it is enough on its own."
    },
    {
      "id": 5,
      "title": "When inputs grow",
      "focus": "05 · Efficiency",
      "goal": "Handle many questions about the same data. Reuse earlier work to avoid scanning the whole input each time.",
      "exit": "Estimate how much work the largest input would take with your first idea."
    },
    {
      "id": 6,
      "title": "Competing plans",
      "focus": "06 · Strategy",
      "goal": "Pair hikers, plan rest days and get out of a maze. Decide when to commit to a choice and when to keep alternatives.",
      "exit": "Explain why the first decision is safe, or which alternatives your solution keeps open."
    },
    {
      "id": 7,
      "title": "The 2026 paper",
      "focus": "07 · Senior challenges",
      "goal": "Solve S1 and S2, then tackle restricted versions of S3, S4 and S5. Read each version’s limits carefully.",
      "exit": "Identify which solutions still work if the subtask limits are removed."
    },
    {
      "id": 8,
      "title": "Race day",
      "focus": "08 · Mock contest",
      "goal": "Try five fresh problems without coaching. The set starts with an accessible question and builds toward a harder finish.",
      "exit": "Pick one missed case, explain the mistake and try it again from a blank file."
    }
  ],
  "lessons": [
    {
      "id": "P01",
      "number": 1,
      "unit": 1,
      "title": "One runner sits out",
      "kind": "lesson",
      "label": "",
      "description": "Four runners try out for a relay. Only three can race. The team’s time is the sum of those three runners’ times. Write a program that finds the fastest possible team time, compares it with the school record and reports the difference in seconds.",
      "input": "Five integers on one line. The first four are the runners’ times in seconds. The fifth is the school record. Each number is between 1 and 10000.",
      "inputNote": "For example, you can read all five numbers and start calculating right away. When testing your solution, try `1` and `10000` because both are valid. The checker will never give you `0` or `10001`.",
      "output": "Print `WIN` if the team is faster than the record, `TIE` if the times are equal or `MISS` if the team is slower. Then print a space and the difference in seconds as a nonnegative number. For a tie, print `TIE 0`.",
      "sample": {
        "input": "18 24 17 20 56",
        "output": "WIN 1",
        "explanation": "Leave out the runner who takes 24 seconds. The others finish in 18 + 17 + 20 = 55 seconds, one second under the record."
      },
      "marks": [],
      "topic": "Compare values with `max`",
      "tutorial": "What was the highest temperature today? Include `<algorithm>` to use `max`. For two readings, `max(12, 19)` gives `19`. For several, put them in braces inside the parentheses, like `max({12, 19, 16, 16})`. The program also checks whether the evening was as warm as the afternoon.",
      "example": "#include <iostream>\n#include <algorithm>\nusing namespace std;\n\nint main() {\n    int morning, noon, afternoon, evening;\n    cin >> morning >> noon >> afternoon >> evening;\n\n    int high = max({morning, noon, afternoon, evening});\n    cout << \"High \" << high << '\\n';\n\n    if (afternoon == evening) {\n        cout << \"Steady\\n\";\n    }\n    return 0;\n}",
      "exampleInput": "12 19 16 16",
      "exampleOutput": "High 19\nSteady",
      "trace": "`cin >>` reads the four numbers in order. The single `=` stores 19 in `high`. The space inside `\"High \"` separates the label from the number. Then `==` compares the last two readings. Both are 16, so the second line prints. Change the last reading to 21 and predict which lines will appear.",
      "starter": "#include <iostream>\n#include <algorithm>\nusing namespace std;\n\nint main() {\n    int a, b, c, d, record;\n    cin >> a >> b >> c >> d >> record;\n    // Decide who sits out, then report the result.\n    return 0;\n}\n",
      "hint": "If you add all four times, what single number should you subtract to get the smallest possible total?",
      "review": "Every team leaves out exactly one runner. Subtracting the largest time gives the smallest possible sum, even if two runners share that time. Compare the result with the record before taking the size of the gap.",
      "reflection": "If runner four must race, what changes in your selection rule?"
    },
    {
      "id": "P02",
      "number": 2,
      "unit": 1,
      "title": "Midnight train",
      "kind": "lesson",
      "label": "",
      "description": "A train leaves at hour H and minute M. Its journey takes D minutes. Find the arrival time on a 24-hour clock, even when the train travels for several days.",
      "input": "H M D, where 0 ≤ H < 24, 0 ≤ M < 60 and 0 ≤ D ≤ 1000000.",
      "output": "Print the arrival hour and minute as two space-separated integers without leading zeros.",
      "sample": {
        "input": "23 48 87",
        "output": "1 15",
        "explanation": "The first 12 minutes take the train to midnight. The remaining 75 minutes take it to 1:15."
      },
      "marks": [],
      "topic": "Integer division and remainders",
      "tutorial": "A baker puts six muffins in each box. With positive integers, `/` counts the full boxes and `%` counts the muffins left over.",
      "example": "#include <iostream>\nusing namespace std;\n\nint main() {\n    int muffins;\n    cin >> muffins;\n    cout << muffins / 6 << \" boxes\\n\";\n    cout << muffins % 6 << \" left\\n\";\n    return 0;\n}",
      "exampleInput": "20",
      "exampleOutput": "3 boxes\n2 left",
      "trace": "Three boxes hold 18 muffins, leaving two loose. Try 5 muffins and then 6. Which result changes when the first box fills up?",
      "starter": "#include <iostream>\nusing namespace std;\n\nint main() {\n    // Write your code here.\n    return 0;\n}\n",
      "hint": "How many minutes are in a whole day? Discard full days before splitting the answer into hours and minutes.",
      "review": "Convert H hours and M minutes into 60H + M. Add D. The remainder after division by 1440 is the minute within the arrival day. Divide that by 60 and report its remainder too.",
      "reflection": "Which input would break a solution that subtracts 24 hours only once?"
    },
    {
      "id": "P03",
      "number": 3,
      "unit": 1,
      "title": "Page turns",
      "kind": "lesson",
      "label": "",
      "description": "A booklet has a cover showing page 1. One turn shows 2 and 3, the next 4 and 5, and so on. You can start at the front or at the last spread. Find the fewest turns to see page P. The final spread may have only one page.",
      "input": "N P, where N is the page count and 1 ≤ P ≤ N ≤ 1000000.",
      "output": "Print the minimum number of turns.",
      "sample": {
        "input": "10 7",
        "output": "2",
        "explanation": "From the front, page 7 takes three turns. From the back, turn from 10 to 8–9 and then 6–7."
      },
      "marks": [],
      "topic": "Select the smaller value with `min`",
      "tutorial": "A lab has one pair of goggles and one apron for each visitor. Use `min` from `<algorithm>` to find how many complete sets the lab can hand out.",
      "example": "#include <iostream>\n#include <algorithm>\nusing namespace std;\n\nint main() {\n    int goggles, aprons;\n    cin >> goggles >> aprons;\n    int sets = min(goggles, aprons);\n    cout << sets << '\\n';\n    return 0;\n}",
      "exampleInput": "8 5",
      "exampleOutput": "5",
      "trace": "Only five people can have both items. Swap the counts and check whether the result changes. What happens if both counts are zero?",
      "starter": "#include <iostream>\n#include <algorithm>\nusing namespace std;\n\nint main() {\n    // Write your code here.\n    return 0;\n}\n",
      "hint": "Find the spread containing P and the spread containing N. Count the difference from each end.",
      "review": "Page P belongs to spread P / 2. From the front this is the cost. From the back it costs N / 2 − P / 2. The difference of two rounded numbers need not equal the rounded difference.",
      "reflection": "Why is (N − P) / 2 sometimes wrong?"
    },
    {
      "id": "P04",
      "number": 4,
      "unit": 1,
      "title": "Meet on the trail",
      "kind": "lesson",
      "label": "",
      "description": "Two runners can each meet anywhere on their own closed stretch of a trail. Count how many integer kilometre markers belong to both stretches. Markers may have negative labels.",
      "input": "Four integers A B C D with −10⁹ ≤ A ≤ B ≤ 10⁹ and −10⁹ ≤ C ≤ D ≤ 10⁹. The stretches are A through B and C through D.",
      "output": "Print the number of possible meeting markers.",
      "sample": {
        "input": "2 8 5 11",
        "output": "4",
        "explanation": "Markers 5, 6, 7 and 8 belong to both stretches."
      },
      "marks": [],
      "topic": "Use expressions inside `min` and `max`",
      "tutorial": "A music player keeps the volume between 0 and 100. `max` can enforce a lower limit, and `min` can enforce an upper limit. Their arguments can be calculations.",
      "example": "#include <iostream>\n#include <algorithm>\nusing namespace std;\n\nint main() {\n    int volume, change;\n    cin >> volume >> change;\n    int raised = max(0, volume + change);\n    cout << min(100, raised) << '\\n';\n    return 0;\n}",
      "exampleInput": "85 20",
      "exampleOutput": "100",
      "trace": "The addition gives 105. The first comparison keeps 105 and the second reduces it to 100. Try `15 -30` to see which comparison changes the value this time.",
      "starter": "#include <iostream>\n#include <algorithm>\nusing namespace std;\n\nint main() {\n    // Write your code here.\n    return 0;\n}\n",
      "hint": "The later start is the first possible meeting point. What if it comes after the earlier finish?",
      "review": "Use max(A, C) and min(B, D). Subtract the left from the right and add one for inclusive endpoints. Clamp negative counts to zero. No scan is needed.",
      "reflection": "Give an input where two stretches touch in exactly one marker."
    },
    {
      "id": "P05",
      "number": 5,
      "unit": 1,
      "title": "The extra ticket",
      "kind": "lesson",
      "label": "",
      "description": "You need at least N tickets. A single costs A dollars. A bundle of K tickets costs B dollars. You may buy any mix and leave spare tickets unused. Find the minimum cost.",
      "input": "N K A B, with 1 ≤ N ≤ 1000000, 2 ≤ K ≤ 100 and 1 ≤ A, B ≤ 1000.",
      "output": "Print the minimum cost in dollars.",
      "sample": {
        "input": "9 5 4 13",
        "output": "26",
        "explanation": "One bundle and four singles cost 29. Two bundles cost 26 even though one ticket is unused."
      },
      "marks": [],
      "topic": "Group arithmetic with parentheses",
      "tutorial": "A potter packs 60 bowls into 20 identical boxes. How many bowls are in seven boxes? C++ groups `*`, `/` and `%` from left to right. With integer division, changing the grouping can change the result.",
      "example": "#include <iostream>\nusing namespace std;\n\nint main() {\n    int bowls = 60, boxes = 20, group = 7;\n    cout << (bowls / boxes) * group << '\\n';\n    cout << bowls * (group / boxes) << '\\n';\n    return 0;\n}",
      "exampleInput": "",
      "exampleOutput": "21\n0",
      "trace": "The first calculation finds three bowls per box, then multiplies by seven. In the second, `7 / 20` gives zero before the multiplication. Which expression models the smaller group?",
      "starter": "#include <iostream>\n#include <algorithm>\nusing namespace std;\n\nint main() {\n    // Write your code here.\n    return 0;\n}\n",
      "hint": "Imagine you already bought enough bundles to cover all but a few tickets. Could another full bundle cost less than the missing singles?",
      "review": "Replace any overpriced bundle with K singles. Otherwise use as many full bundles as fit. For the remaining r tickets, pay the smaller of r × A and B. Buying still more bundles cannot help because all prices are positive.",
      "reflection": "Find three examples. Make singles cheapest in one, a mix cheapest in another and an extra bundle cheapest in the third."
    },
    {
      "id": "P06",
      "number": 6,
      "unit": 2,
      "title": "Personal bests",
      "kind": "lesson",
      "label": "",
      "description": "Count how many laps set a new personal best and report the lap number of the fastest time. The first lap sets a record. Equal times never set new records. Number laps from 1.",
      "input": "N from 1 to 100000, then N lap times in seconds, each from 1 to 100000.",
      "output": "Print the record count and the earliest fastest lap number, separated by a space.",
      "sample": {
        "input": "5\n70 68 68 72 61",
        "output": "3 5",
        "explanation": "Lap 1 sets 70, lap 2 improves to 68 and lap 5 improves to 61. Lap 3 only ties."
      },
      "marks": [],
      "topic": "Count with a `for` loop",
      "tutorial": "A lighthouse flashes once per second. Every third flash is blue. In `for (int i = 1; i <= n; ++i)`, start at 1, check the limit before each pass and increase the number by one afterward.",
      "example": "#include <iostream>\nusing namespace std;\n\nint main() {\n    int n;\n    cin >> n;\n    int blue = 0;\n    for (int i = 1; i <= n; ++i) {\n        if (i % 3 == 0) {\n            ++blue;\n            cout << i << ' ' << blue << '\\n';\n        }\n    }\n    return 0;\n}",
      "exampleInput": "7",
      "exampleOutput": "3 1\n6 2",
      "trace": "Flash 3 is the first blue one and flash 6 is the second. Declaring `blue` before the loop lets it keep its count. What would happen if you set it to zero inside the loop?",
      "starter": "#include <iostream>\n#include <algorithm>\nusing namespace std;\n\nint main() {\n    int n;\n    cin >> n;\n    for (int i = 1; i <= n; ++i) {\n        int t;\n        cin >> t;\n        // Keep track of new records.\n    }\n    // Print the two answers.\n    return 0;\n}\n",
      "hint": "Read the first lap separately. Which three facts about earlier laps matter when a new time arrives?",
      "review": "Start with one record at lap 1. For a strictly faster time update the best, its position and the record count together. A tie changes nothing. This uses constant storage and O(N) time.",
      "reflection": "Should there be one or three records if all three laps have the same time?"
    },
    {
      "id": "P07",
      "number": 7,
      "unit": 2,
      "title": "Strong finish",
      "kind": "lesson",
      "label": "",
      "description": "A faster lap takes strictly less time than the immediately preceding lap. Count the faster laps and find the largest improvement in seconds between neighbouring laps.",
      "input": "N from 1 to 100000, then N lap times in seconds, each from 1 to 100000.",
      "output": "Print the count and the largest improvement, or `0 0` if there are no improvements.",
      "sample": {
        "input": "5\n70 68 68 72 61",
        "output": "2 11",
        "explanation": "68 improves on 70 by 2, and 61 improves on 72 by 11. The largest gain is 11."
      },
      "marks": [],
      "topic": "Replace a stored value with `=`",
      "tutorial": "An editor lets you type a new word and undo the last edit. Save a copy of the current word before you replace it. A `string` from `<string>` holds text.",
      "example": "#include <iostream>\n#include <string>\nusing namespace std;\n\nint main() {\n    string current, backup;\n    cin >> current;\n    backup = current;\n    cin >> current;\n    cout << current << '\\n';\n    current = backup;\n    cout << current << '\\n';\n    return 0;\n}",
      "exampleInput": "red blue",
      "exampleOutput": "blue\nred",
      "trace": "Reading `blue` replaces the text in `current`. The backup still says `red`. The last assignment restores it. Predict the output if you move `backup = current;` after the second read.",
      "starter": "#include <iostream>\n#include <algorithm>\nusing namespace std;\n\nint main() {\n    // Write your code here.\n    return 0;\n}\n",
      "hint": "Read the first value before the loop. There are N − 1 neighbouring pairs.",
      "review": "Update previous on every lap, even on a slower lap. Accumulate positive differences only. Starting the maximum at zero also handles no improvements.",
      "reflection": "Give a sequence where the third lap improves on the second without setting a personal record."
    },
    {
      "id": "P08",
      "number": 8,
      "unit": 2,
      "title": "The late announcement",
      "kind": "lesson",
      "label": "",
      "description": "After all N runners finish, an official announces the position J of the runner under review. Determine that runner’s rank. A runner’s rank is one plus the number of strictly faster runners. Ties share a rank.",
      "input": "N from 1 to 100000, then N finish times in seconds, each from 1 to 100000. The last line contains J from 1 to N, indicating the runner’s position in the input list.",
      "output": "Print the rank of the requested runner.",
      "sample": {
        "input": "5\n70 68 68 72 61\n3",
        "output": "2",
        "explanation": "The third runner took 68 seconds. Only the 61-second runner was faster, so the rank is 2."
      },
      "marks": [],
      "topic": "Read and write a `vector`",
      "tutorial": "A robot has three storage bins. The declaration `vector<int> bins(3)` creates three integer slots. The first index is 0 and the last is 2. Use square brackets to read or replace one slot.",
      "example": "#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    vector<int> bins(3);\n    for (int i = 0; i < 3; ++i) {\n        cin >> bins[i];\n    }\n    bins[1] = 0;\n    cout << bins[0] << ' ' << bins[1] << ' '\n         << bins[2] << '\\n';\n    return 0;\n}",
      "exampleInput": "4 8 6",
      "exampleOutput": "4 0 6",
      "trace": "The loop fills slots 0, 1 and 2 in order. Emptying slot 1 changes only the middle count. How would you empty the last bin?",
      "starter": "#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    int n;\n    cin >> n;\n    vector<int> a(n);\n    for (int i = 0; i < n; ++i) cin >> a[i];\n    // Read J and determine the rank.\n    return 0;\n}\n",
      "hint": "Look up the requested time. Count other times strictly below it.",
      "review": "Store N values, then read J. Compare every value with a[J − 1]. Counting only smaller values gives tied runners the same rank. Both time and storage are O(N).",
      "reflection": "What would you lose by sorting before looking up J?"
    },
    {
      "id": "P09",
      "number": 9,
      "unit": 2,
      "title": "Sudden death",
      "kind": "lesson",
      "label": "",
      "description": "A earns a point for every A in a rally log and B earns a point for every B. A game ends as soon as one player has at least 4 points and leads by at least 2. The log may include rallies from later games. Report only the first game’s result.",
      "input": "A nonempty word of up to 100000 characters A or B.",
      "output": "Print the winner and the rally number at which the game ended, separated by a space. If the game is unfinished, print `PLAY`.",
      "sample": {
        "input": "AAABBBAABA",
        "output": "A 8",
        "explanation": "After six rallies it is 3–3. A leads 4–3 after seven and 5–3 after eight. Stop there."
      },
      "marks": [],
      "topic": "Read characters and stop early",
      "tutorial": "A scanner looks for the letter `X` after the first two characters of a label. A range-based loop visits each character in a `string`. Single quotes mark a single character. `&&` requires both tests to pass.",
      "example": "#include <iostream>\n#include <string>\nusing namespace std;\n\nint main() {\n    string label;\n    cin >> label;\n    int position = 0;\n    for (char c : label) {\n        ++position;\n        if (c == 'X' && position > 2) {\n            cout << position << '\\n';\n            return 0;\n        }\n    }\n    cout << \"Clear\\n\";\n    return 0;\n}",
      "exampleInput": "XBOXZ",
      "exampleOutput": "4",
      "trace": "The first X fails the position test. The second X is at position 4, where `return 0;` ends the program before the loop visits Z. Try `XXAB` to reach the last line.",
      "starter": "#include <iostream>\n#include <string>\nusing namespace std;\n\nint main() {\n    // Write your code here.\n    return 0;\n}\n",
      "hint": "Check both the minimum score and the lead. The rally number is the sum of the two scores.",
      "review": "Once A ≥ 4 and A ≥ B + 2, report A and stop. Test B symmetrically. Reaching the end of the log without returning means the game continues.",
      "reflection": "Why can looking only at the final score name the wrong winner?"
    },
    {
      "id": "P10",
      "number": 10,
      "unit": 2,
      "title": "Second on the podium",
      "kind": "lesson",
      "label": "",
      "description": "All runners with the fastest time get gold. The next distinct time gets silver. Find the silver time.",
      "input": "N from 1 to 100000, then N finish times in seconds, each from 1 to 100000.",
      "output": "Print the silver time or −1 if there is no second distinct time.",
      "sample": {
        "input": "5\n70 68 68 72 61",
        "output": "68",
        "explanation": "61 wins gold and both 68s win silver. Repeated times occupy a single place."
      },
      "marks": [],
      "topic": "Choose a branch with `else if`",
      "tutorial": "A greenhouse has a heater and a fan. Use `else if` to try a second condition when the first one fails. The final `else` covers everything left.",
      "example": "#include <iostream>\nusing namespace std;\n\nint main() {\n    int temperature;\n    cin >> temperature;\n    if (temperature < 15) {\n        cout << \"Heat\\n\";\n    } else if (temperature > 25) {\n        cout << \"Fan\\n\";\n    } else {\n        cout << \"Off\\n\";\n    }\n    return 0;\n}",
      "exampleInput": "25",
      "exampleOutput": "Off",
      "trace": "At exactly 25 neither strict comparison passes, so both devices stay off. Try 14 and 26 to see the other branches.",
      "starter": "#include <iostream>\n#include <algorithm>\nusing namespace std;\n\nint main() {\n    // Write your code here.\n    return 0;\n}\n",
      "hint": "When a new gold time appears, what happens to the old gold time?",
      "review": "Move the old minimum into second place before overwriting it. Otherwise update second only when the input is strictly above first and below second. Leave ties alone.",
      "reflection": "How could you do it if you had room to remember only two times?"
    },
    {
      "id": "P11",
      "number": 11,
      "unit": 3,
      "title": "A close election",
      "kind": "lesson",
      "label": "",
      "description": "A club has ten candidates numbered 0 to 9. The most votes wins. If candidates tie for first, the lower number wins. Find the winner and the number of additional votes the runner-up needs to become the new winner. The runner-up is the highest-ranked other candidate under the same rules. Only the runner-up receives new votes.",
      "input": "N from 1 to 100000 followed by N integers from 0 to 9.",
      "output": "Print the winner’s number, a space and the smallest number of extra votes needed by the runner-up.",
      "sample": {
        "input": "5\n4 2 4 2 9",
        "output": "2 1",
        "explanation": "Candidates 2 and 4 have two votes each. Candidate 2 wins the tie. One more vote gives 4 an outright win."
      },
      "marks": [],
      "topic": "Initialize and update vector slots",
      "tutorial": "Four players each start a game with three lives. In `vector<int> lives(4, 3)`, the first argument sets the number of slots and the second sets the initial value of every slot.",
      "example": "#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    vector<int> lives(4, 3);\n    int bonus;\n    cin >> bonus;\n    ++lives[bonus];\n    for (int value : lives) cout << value << '\\n';\n    return 0;\n}",
      "exampleInput": "2",
      "exampleOutput": "3\n3\n4\n3",
      "trace": "The input is a player index from 0 to 3. Only the third player gets a bonus because the first slot is numbered zero. What changes if you swap the two constructor arguments?",
      "starter": "#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    // Write your code here.\n    return 0;\n}\n",
      "hint": "Rank all ten candidates, even those with no votes. Would reaching a tie be enough for the runner-up?",
      "review": "Count votes for each candidate. Rank by decreasing vote count, breaking ties by increasing number. The runner-up needs to erase the vote gap. One more vote is needed only if the winner has the smaller number.",
      "reflection": "For votes 7, 7, 2, why does just one additional vote change the winner?"
    },
    {
      "id": "P12",
      "number": 12,
      "unit": 3,
      "title": "Views of the finish",
      "kind": "lesson",
      "label": "",
      "description": "Spectators stand in a row. The finish line is to the right. A spectator can see it only if every person to their right is strictly shorter. Count spectators with a clear view. The rightmost person always sees it.",
      "input": "N from 1 to 100000 followed by N heights from 1 to 300 in left-to-right order.",
      "output": "Print the number with a clear view.",
      "sample": {
        "input": "5\n9 3 7 7 4",
        "output": "3",
        "explanation": "The rightmost 4, the rightmost 7 and the 9 can see. The two 7s have equal height, so the nearer one blocks the other."
      },
      "marks": [],
      "topic": "Count backwards with `--`",
      "tutorial": "A launch countdown should include zero. The operator `--` subtracts one. A signed `int` can go below zero, which lets the loop condition become false.",
      "example": "#include <iostream>\nusing namespace std;\n\nint main() {\n    int start;\n    cin >> start;\n    for (int i = start; i >= 0; --i) {\n        cout << i << '\\n';\n    }\n    cout << \"Launch\\n\";\n    return 0;\n}",
      "exampleInput": "3",
      "exampleOutput": "3\n2\n1\n0\nLaunch",
      "trace": "After printing 0 the loop decreases `i` to −1. The test `i >= 0` then fails. Try changing the comparison to `i > 0` and predict the missing line.",
      "starter": "#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    int n;\n    cin >> n;\n    vector<int> a(n);\n    for (int i = 0; i < n; ++i) cin >> a[i];\n    // Try reading the heights from right to left.\n    return 0;\n}\n",
      "hint": "Keep the greatest height already seen from the right. What comparison handles a tie?",
      "review": "Start the tallest height at zero because heights are positive. A new strict maximum adds one visible person. A single backward scan avoids comparing every spectator against the entire suffix.",
      "reflection": "If equal heights were allowed to see past each other, which comparison would change?"
    },
    {
      "id": "P13",
      "number": 13,
      "unit": 3,
      "title": "Pack the bus",
      "kind": "lesson",
      "label": "",
      "description": "The school has B dollars to cover bus fares. Each listed price buys one particular student’s ticket, and no student needs two. Find the most students who can ride.",
      "input": "N and budget B, then N prices. 1 ≤ N ≤ 100000, 0 ≤ B ≤ 10¹⁴ and each price is 1 to 10⁹.",
      "output": "Maximum number of students who can ride.",
      "sample": {
        "input": "5 12\n8 2 6 3 5",
        "output": "3",
        "explanation": "The three cheapest cost 2 + 3 + 5 = 10. Adding 6 exceeds 12."
      },
      "marks": [],
      "topic": "Sort large integers",
      "tutorial": "Three telescopes report distances in kilometres. Read them directly into `long long` values, since some exceed the usual 32-bit `int` range. Use `sort` from `<algorithm>` to arrange a vector in increasing order.",
      "example": "#include <iostream>\n#include <algorithm>\n#include <vector>\nusing namespace std;\n\nint main() {\n    vector<long long> distances(3);\n    for (int i = 0; i < 3; ++i) {\n        cin >> distances[i];\n    }\n    sort(distances.begin(), distances.end());\n    for (long long km : distances) cout << km << '\\n';\n    return 0;\n}",
      "exampleInput": "5000000000 730000 4000000000",
      "exampleOutput": "730000\n4000000000\n5000000000",
      "trace": "The loop stores the three distances in input order. Sorting changes the vector itself, moving the shortest distance into slot zero. Try entering the same distance twice.",
      "starter": "#include <iostream>\n#include <algorithm>\n#include <vector>\nusing namespace std;\n\nint main() {\n    // Write your code here.\n    return 0;\n}\n",
      "hint": "Imagine swapping a student you selected for someone with a cheaper ticket. Can that ever put you over budget?",
      "review": "Sort the fares from cheapest to most expensive. Keep buying tickets until the next one would exceed the budget. Any choice of k students costs at least the sum of the k cheapest tickets. If those do not fit, no group of that size can. Sorting takes O(N log N) time.",
      "reflection": "Why can replacing an expensive ticket with a cheaper one never hurt?"
    },
    {
      "id": "P14",
      "number": 14,
      "unit": 3,
      "title": "Closest finish",
      "kind": "lesson",
      "label": "",
      "description": "A race organizer wants to photograph the closest finish. Of all pairs of runners, find the smallest gap between their finish times. Two different runners can have the same time.",
      "input": "N from 2 to 100000 followed by N integer times from 0 to 1000000000.",
      "output": "The smallest difference.",
      "sample": {
        "input": "4\n22 4 18 5",
        "output": "1",
        "explanation": "4 and 5 are only one second apart."
      },
      "marks": [],
      "topic": "Sort part of a vector",
      "tutorial": "A playlist has a pinned first song. Sort the other songs by duration. The first argument of `sort` marks where to start, and the second marks where to stop, excluding that position.",
      "example": "#include <iostream>\n#include <algorithm>\n#include <vector>\nusing namespace std;\n\nint main() {\n    vector<int> minutes = {8, 6, 2, 4};\n    sort(minutes.begin() + 1, minutes.end());\n    for (int duration : minutes) cout << duration << '\\n';\n    return 0;\n}",
      "exampleInput": "",
      "exampleOutput": "8\n2\n4\n6",
      "trace": "`begin() + 1` skips the pinned song. `end()` sits just past the last song, so the final 4 takes part in the sort. Remove `+ 1` and predict where the 8 goes.",
      "starter": "#include <iostream>\n#include <algorithm>\n#include <vector>\nusing namespace std;\n\nint main() {\n    // Read the input and solve the problem.\n    return 0;\n}\n",
      "hint": "Imagine the runners standing in finish-time order. Can a runner between two other runners make a smaller gap?",
      "review": "Sort the times. Any two non-neighbouring times have a gap at least as large as one of the gaps between them. Checking neighbours therefore suffices. Sorting costs O(N log N), then scanning costs O(N). Testing every pair instead would take almost five billion comparisons at the limit.",
      "reflection": "What must the minimum gap be if two times are equal?"
    },
    {
      "id": "P15",
      "number": 15,
      "unit": 3,
      "title": "One disputed result",
      "kind": "lesson",
      "label": "",
      "description": "A season log uses W for a win and L for a loss. A referee can change at most one loss to a win. What is the longest uninterrupted streak of wins the team could finish with anywhere in the log?",
      "input": "One string containing 1 to 100000 characters, each W or L.",
      "output": "Print the greatest possible length of a winning streak.",
      "sample": {
        "input": "WLWWWLWW",
        "output": "6",
        "explanation": "Overturn the second loss. The final three wins before it and the two wins after it join into a streak of six."
      },
      "marks": [],
      "topic": "Store a yes-or-no answer with `bool`",
      "tutorial": "A library card can be active or inactive. A `bool` stores `true` or `false`. Use the value directly in an `if`, and use `!` to reverse it.",
      "example": "#include <iostream>\nusing namespace std;\n\nint main() {\n    bool active = false;\n    int code;\n    cin >> code;\n    if (code == 42) active = true;\n    if (active) cout << \"Welcome\\n\";\n    if (!active) cout << \"Try again\\n\";\n    return 0;\n}",
      "exampleInput": "42",
      "exampleOutput": "Welcome",
      "trace": "The comparison succeeds, so the assignment changes `active` to true. That makes `!active` false. Try a different code and follow both conditions.",
      "starter": "#include <iostream>\n#include <algorithm>\n#include <string>\nusing namespace std;\n\nint main() {\n    // Write your code here.\n    return 0;\n}\n",
      "hint": "Picture the loss you change. Which two blocks of wins would it join?",
      "review": "Keep the number of wins since the most recent loss and the number immediately before that loss. At each new loss, discard the older run, save the current run and restart it. At each position compare the best so far with the two runs plus one if a loss has appeared. No loss means there is nothing to flip. This scans the log once.",
      "reflection": "Why can overturning the first loss give a worse result than waiting for a later one?"
    },
    {
      "id": "P16",
      "number": 16,
      "unit": 4,
      "title": "Exactly N moves",
      "kind": "lesson",
      "label": "",
      "description": "A robot starts at A on an infinite number line. Every move changes its position by exactly 1 in either direction. It must stop at B after exactly N moves. It cannot stand still.",
      "input": "A B N with −10⁹ ≤ A, B ≤ 10⁹ and 0 ≤ N ≤ 10⁹.",
      "output": "Print `YES` if possible or `NO` otherwise.",
      "sample": {
        "input": "2 5 4",
        "output": "NO",
        "explanation": "Three moves reach 5 directly. One extra move must change the endpoint. Four moves therefore cannot work."
      },
      "marks": [],
      "topic": "Use `abs` and test divisibility",
      "tutorial": "A game awards bonus points for exact multiples of five, including negative scores. `abs` from `<cstdlib>` returns the size of a number without its sign. `%` gives the remainder after division.",
      "example": "#include <iostream>\n#include <cstdlib>\nusing namespace std;\n\nint main() {\n    int score;\n    cin >> score;\n    int size = abs(score);\n    cout << size << '\\n';\n    if (size % 5 == 0) cout << \"Bonus\\n\";\n    return 0;\n}",
      "exampleInput": "-15",
      "exampleOutput": "15\nBonus",
      "trace": "`abs(-15)` gives 15, and `15 % 5` is zero. Try −14. To test if the size is even, which divisor would you use?",
      "starter": "#include <iostream>\n#include <cstdlib>\nusing namespace std;\n\nint main() {\n    // Write your code here.\n    return 0;\n}\n",
      "hint": "Can two extra moves cancel? Can one? Also check that there are enough moves to cover the distance.",
      "review": "Let d = |A − B|. You need at least d moves. Each remaining pair can be spent moving out and back. An odd number left over cannot work because the final parity would be wrong. Together these conditions are necessary and sufficient.",
      "reflection": "What changes if the robot can also stand still for one move?"
    },
    {
      "id": "P17",
      "number": 17,
      "unit": 4,
      "title": "Card partners",
      "kind": "lesson",
      "label": "",
      "description": "Each of N players holds a numbered card. Two players are partners if the numbers on their cards are both divisible by some integer greater than 1. Count different pairs of partners. Each pair counts once, even if it shares several divisors.",
      "input": "N from 2 to 500 followed by N positive integers up to 1000000.",
      "output": "Print the number of different pairs of partners.",
      "sample": {
        "input": "4\n6 10 15 7",
        "output": "3",
        "explanation": "The pairs (6,10), (6,15) and (10,15) work. No pair using 7 works."
      },
      "marks": [],
      "topic": "Simplify a ratio with `gcd`",
      "tutorial": "A photo is 1200 pixels wide and 800 pixels tall. Reduce its width and height to the smallest whole-number ratio. C++17 provides `gcd` in `<numeric>` to find the greatest common divisor.",
      "example": "#include <iostream>\n#include <numeric>\nusing namespace std;\n\nint main() {\n    int width, height;\n    cin >> width >> height;\n    int factor = gcd(width, height);\n    cout << factor << '\\n';\n    cout << width / factor << ':' << height / factor << '\\n';\n    return 0;\n}",
      "exampleInput": "1200 800",
      "exampleOutput": "400\n3:2",
      "trace": "400 divides both dimensions exactly. Dividing by it leaves 3 and 2. Try dimensions 7 and 5 to see what happens when the greatest common divisor is 1.",
      "starter": "#include <iostream>\n#include <vector>\n#include <numeric>\nusing namespace std;\n\nint main() {\n    // Write your code here.\n    return 0;\n}\n",
      "hint": "For four players, write out all six pairs by hand. What rule avoids counting a pair twice?",
      "review": "Consider every pair of indices with i < j. This includes every pair exactly once. Their greatest common divisor is greater than one exactly when a shared divisor exists. The limit of 500 cards allows 124750 pair checks.",
      "reflection": "How many times should a pair of cards marked 12 and 24 count?"
    },
    {
      "id": "P18",
      "number": 18,
      "unit": 4,
      "title": "Three-card challenge",
      "kind": "lesson",
      "label": "",
      "description": "Two players must each take at least one of three cards. No card can be taken twice. They can leave a card unused. Can they make their two totals divisible by the same integer greater than 1?",
      "input": "Three positive integers A B C, each at most 10¹².",
      "output": "Print `YES` if possible and `NO` otherwise.",
      "sample": {
        "input": "7 2 5",
        "output": "YES",
        "explanation": "7 and 2 + 5 both equal 7. None of the single-card pairs would have worked."
      },
      "marks": [],
      "topic": "Combine alternatives with `||`",
      "tutorial": "A data plan sends a warning if either downloads or uploads reach a limit. The operator `||` succeeds when at least one side is true. Use `long long` for counts of bytes.",
      "example": "#include <iostream>\nusing namespace std;\n\nint main() {\n    long long down, up;\n    cin >> down >> up;\n    long long limit = 3000000000LL;\n    if (down >= limit || up >= limit) {\n        cout << \"Warning\\n\";\n    } else {\n        cout << \"OK\\n\";\n    }\n    return 0;\n}",
      "exampleInput": "2500000000 3100000000",
      "exampleOutput": "Warning",
      "trace": "The first comparison fails, but the second succeeds. Both sides may also be true. Try setting both counts just below the limit. The `LL` suffix gives the constant the same type as the counts.",
      "starter": "#include <iostream>\n#include <numeric>\nusing namespace std;\n\nint main() {\n    // Write your code here.\n    return 0;\n}\n",
      "hint": "List all choices of a single card. For each one, the other player can take either or both remaining cards.",
      "review": "At least one player must have a single card. Either both take one card, giving three possible pairs, or one takes the other two cards, giving three possible splits. Test each pair of totals for a greatest common divisor larger than 1. Swapping players cannot change the result.",
      "reflection": "Find three card values that work together even though none of their individual pairs has a shared factor."
    },
    {
      "id": "P19",
      "number": 19,
      "unit": 4,
      "title": "Build a podium",
      "kind": "lesson",
      "label": "",
      "description": "Distribute N identical blocks among three podium columns. All heights must be positive integers. First place must be taller than second and second taller than third. Make the tallest column as short as possible.",
      "input": "One integer N from 1 to 10¹⁸.",
      "output": "Print the smallest possible tallest height, or −1 if there is no valid podium.",
      "sample": {
        "input": "10",
        "output": "5",
        "explanation": "With tallest height 4, even 4 + 3 + 2 gives only 9. Heights 5, 3 and 2 give 10."
      },
      "marks": [],
      "topic": "Keep large products exact with `LL`",
      "tutorial": "A digital mural measures 90,000 pixels by 80,000 pixels. Its pixel count exceeds the usual 32-bit `int` range. Multiplying by `1LL` at the start makes C++ use `long long` arithmetic from the first multiplication.",
      "example": "#include <iostream>\nusing namespace std;\n\nint main() {\n    int width = 90000, height = 80000;\n    long long pixels = 1LL * width * height;\n    cout << pixels << '\\n';\n    return 0;\n}",
      "exampleInput": "",
      "exampleOutput": "7200000000",
      "trace": "The first product is a `long long` with value 90000. Multiplying by 80000 then gives 7,200,000,000. Assigning to a wide variable happens after the calculation, so the type of the factors matters.",
      "starter": "#include <iostream>\n#include <algorithm>\nusing namespace std;\n\nint main() {\n    // Write your code here.\n    return 0;\n}\n",
      "hint": "With maximum height H, at most H + (H − 1) + (H − 2) blocks fit. Also check the smallest possible podium.",
      "review": "The minimum total is 3 + 2 + 1 = 6. For N ≥ 6, the tallest possible arrangement under a height limit H holds 3H − 3 blocks. The first H that works is ceil(N/3) + 1. Start with H, H − 1, H − 2. If you have one extra block, remove it from the shortest. If you have two extra, remove one each from the middle and shortest. These adjustments keep all heights distinct and positive.",
      "reflection": "Construct a podium for 7, 8 and 9. Why is the same tallest height enough for all three?"
    },
    {
      "id": "P20",
      "number": 20,
      "unit": 4,
      "title": "The shortest route",
      "kind": "lesson",
      "label": "S1 · Shortest route",
      "description": "A frog starts on pad A and wants to land on B. Pads lie at every integer on a number line. Each hop moves either 1 or K pads, forward or backward. Find the fewest hops. The frog may pass B and come back.",
      "input": "Four lines containing A, B, K and T. −10¹⁸ ≤ A, B ≤ 10¹⁸ and 2 ≤ K ≤ 10¹⁸. T is always 1.",
      "output": "The minimum hop count.",
      "sample": {
        "input": "0\n11\n4\n1",
        "output": "4",
        "explanation": "Stopping at 8 costs 2 + 3. Going to 12 costs 3 + 1. Choose 4."
      },
      "marks": [],
      "topic": "Subtract large values safely",
      "tutorial": "Two cameras have clocks that report timestamps in microseconds. Use `long long` for both readings so subtraction happens in that type, then use `abs` from `<cstdlib>` to find the size of the disagreement.",
      "example": "#include <iostream>\n#include <cstdlib>\nusing namespace std;\n\nint main() {\n    long long cameraA, cameraB;\n    cin >> cameraA >> cameraB;\n    long long offset = cameraB - cameraA;\n    cout << offset << '\\n';\n    cout << abs(offset) << '\\n';\n    return 0;\n}",
      "exampleInput": "9000000000 4000000000",
      "exampleOutput": "-5000000000\n5000000000",
      "trace": "The second camera is behind, so the offset is negative. Swapping the two readings changes the sign of the first line. The second line stays the same.",
      "starter": "#include <iostream>\n#include <algorithm>\n#include <cstdlib>\nusing namespace std;\n\nint main() {\n    // Read the input and solve the problem.\n    return 0;\n}\n",
      "hint": "Pretend the target is D pads to the right. Compare the last giant landing before or at D with the next landing beyond it.",
      "review": "Let D = |B − A|, q = D / K and r = D % K. Stopping short costs q + r. Passing the target and returning costs q + 1 + K − r. Take the smaller. Each giant removed from q saves one hop but adds K single steps. After passing the target, another giant only takes you farther away. Opposing pairs cannot improve the minimum.",
      "reflection": "Find one input where you should stop short and one where you should overshoot."
    },
    {
      "id": "P21",
      "number": 21,
      "unit": 5,
      "title": "Paint the parking lot",
      "kind": "lesson",
      "label": "S2 · Small garage",
      "description": "Spots are numbered 1 through N. Each lamp lights its own position P and up to S spots on both sides. Answer Q questions asking whether spot X is lit by at least one lamp.",
      "input": "N, L and Q on separate lines. Next come L lines of P S, then Q lines of X. Positions P and X are 1 to N, spread S is 0 to N. 1 ≤ N, Q ≤ 50 and 0 ≤ L ≤ 50.",
      "output": "For every query, print `Y` if lit or `N` if dark, one per line.",
      "sample": {
        "input": "10\n3\n4\n8 0\n1 1\n4 2\n4\n10\n7\n1",
        "output": "Y\nN\nN\nY",
        "explanation": "The beams cover 8, 1–2 and 2–6. Spots 10 and 7 are dark."
      },
      "marks": [],
      "topic": "Use one-based labels in a vector",
      "tutorial": "A building has floors numbered 1 through 5. To use each floor number directly as an index, reserve six slots and leave slot zero unused.",
      "example": "#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    int floors = 5;\n    vector<int> rooms(floors + 1, 0);\n    rooms[1] = 12;\n    rooms[5] = 8;\n    int floor;\n    cin >> floor;\n    cout << rooms[floor] << '\\n';\n    return 0;\n}",
      "exampleInput": "5",
      "exampleOutput": "8",
      "trace": "The six slots have indices 0 through 5. The top floor fits in the last slot. What will the program print for floor 3, whose entry was never changed?",
      "starter": "#include <iostream>\n#include <algorithm>\n#include <vector>\nusing namespace std;\n\nint main() {\n    int n, l, q;\n    cin >> n >> l >> q;\n    vector<int> lit(n + 1, 0);\n    // Mark each beam.\n    // Answer the queries.\n    return 0;\n}\n",
      "hint": "Can you record a yes or no for every spot before anyone starts asking questions?",
      "review": "Mark every spot in each lamp’s range, clipping the endpoints to 1 and N. A question then takes one lookup. The small limits allow at most 2500 visits. At 500000 spots and lamps this would become 250 billion, so remember which part of the work repeats.",
      "reflection": "Estimate the number of visits for 50 beams covering 50 spots each."
    },
    {
      "id": "P22",
      "number": 22,
      "unit": 5,
      "title": "Training log",
      "kind": "lesson",
      "label": "",
      "description": "A coach asks Q questions about the same training log. For each question, find the total distance run from day L through day R, including both days.",
      "input": "N Q, each from 1 to 100000. Then N distances from 0 to 1000000000, followed by Q pairs L R with 1 ≤ L ≤ R ≤ N.",
      "output": "One sum per question, each on its own line.",
      "sample": {
        "input": "4 3\n3 8 2 5\n1 4\n2 3\n4 4",
        "output": "18\n10\n5",
        "explanation": "All four days total 18. Days 2 and 3 total 10. Day 4 alone is 5."
      },
      "marks": [],
      "topic": "Store intermediate results in a vector",
      "tutorial": "A printer produces twice as many labels each round, starting with one label in round zero. A `vector<long long>` lets you keep each earlier result and look it up later.",
      "example": "#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    vector<long long> labels(6, 0);\n    labels[0] = 1;\n    for (int i = 1; i <= 5; ++i) {\n        labels[i] = 2 * labels[i - 1];\n    }\n    cout << labels[5] << ' ' << labels[2] << '\\n';\n    return 0;\n}",
      "exampleInput": "",
      "exampleOutput": "32 4",
      "trace": "The table grows from `1` to `2, 4, 8, 16, 32`. After the loop, the program can answer questions about rounds 5 and 2 in either order. What changes if round zero starts with 3 labels?",
      "starter": "#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    // Write your code here.\n    return 0;\n}\n",
      "hint": "If you already knew the totals from day 1 to every possible ending day, could you answer a question with one subtraction?",
      "review": "Store prefix[i], the sum through day i, starting with prefix[0] = 0. Each answer is prefix[R] − prefix[L − 1]. This removes exactly the days before L. The whole program takes O(N + Q) time. The largest sum can reach 10¹⁴.",
      "reflection": "How can you use the same formula for a single day?"
    },
    {
      "id": "P23",
      "number": 23,
      "unit": 5,
      "title": "Festival dates",
      "kind": "lesson",
      "label": "",
      "description": "A festival must run for exactly K consecutive days. Each day has a predicted profit or loss. Pick the block with the highest total profit. If several blocks tie, pick the earliest. Cancelling is not allowed.",
      "input": "N and K, then N daily profits. 1 ≤ K ≤ N ≤ 200000. Each profit is an integer between −10⁹ and 10⁹.",
      "output": "Print the first day of the chosen block, counting from 1, then a space and its total profit.",
      "sample": {
        "input": "6 3\n5 -8 6 3 -1 2",
        "output": "3 8",
        "explanation": "Days 3 through 5 earn 6 + 3 − 1 = 8. Starting on day 4 earns only 4."
      },
      "marks": [],
      "topic": "Update a total with `+=` and `-=`",
      "tutorial": "A warehouse receives a shipment and then fills an order. `stock += x` is shorthand for `stock = stock + x`. The matching operator `-=` subtracts from the stored value.",
      "example": "#include <iostream>\nusing namespace std;\n\nint main() {\n    long long stock = 30;\n    int received, shipped;\n    cin >> received >> shipped;\n    stock += received;\n    cout << stock << '\\n';\n    stock -= shipped;\n    cout << stock << '\\n';\n    return 0;\n}",
      "exampleInput": "12 9",
      "exampleOutput": "42\n33",
      "trace": "The first update changes 30 to 42. The second starts with 42 and leaves 33. If a correction is negative, what does `stock -= -2` do?",
      "starter": "#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    // Write your code here.\n    return 0;\n}\n",
      "hint": "When you slide a block one day to the right, all but two of the daily contributions stay the same.",
      "review": "Add the first K days once. On each shift subtract the outgoing value and add the incoming one. Save a new start only if its profit strictly improves on the current best. Initializing with the first real block also handles losses. Time is O(N).",
      "reflection": "If the latest tied block should win, which comparison changes?"
    },
    {
      "id": "P24",
      "number": 24,
      "unit": 5,
      "title": "First open seat",
      "kind": "lesson",
      "label": "",
      "description": "For each requested minimum X, find the first seat in the sorted list with a label at least X. Labels can repeat.",
      "input": "N and Q from 1 to 100000. Next N nondecreasing integers, then Q queries X. All labels and X are from 0 to 1000000000.",
      "output": "For each query print its 1-based position on a new line, or −1 if none exists.",
      "sample": {
        "input": "4 4\n2 5 5 8\n5\n6\n9\n0",
        "output": "2\n4\n-1\n1",
        "explanation": "The first 5 is at position 2. The first label at least 6 is 8. No label reaches 9. Every label reaches 0."
      },
      "marks": [],
      "topic": "Repeat a calculation with `while`",
      "tutorial": "A sheet of paper is folded in half until it is at most 10 centimetres wide. A `while` loop checks its condition before every pass. Here the width is an integer, so division drops any fractional part.",
      "example": "#include <iostream>\nusing namespace std;\n\nint main() {\n    int width;\n    cin >> width;\n    while (width > 10) {\n        width = width / 2;\n        cout << width << '\\n';\n    }\n    return 0;\n}",
      "exampleInput": "80",
      "exampleOutput": "40\n20\n10",
      "trace": "The width gets smaller on every pass. At 10 the condition becomes false. Start at 8 and the loop runs zero times. Why would the loop never finish if you removed the assignment and started at 80?",
      "starter": "#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    int n, q;\n    cin >> n >> q;\n    vector<int> a(n);\n    for (int i = 0; i < n; ++i) cin >> a[i];\n    // Start a fresh search for each query.\n    return 0;\n}\n",
      "hint": "Which half of the sorted list can you rule out by looking at just the middle label?",
      "review": "Use a half-open search interval [lo, hi), initially [0, N). If a[mid] is below X, discard everything through mid. Otherwise keep mid as the upper boundary. When lo equals hi it is the first qualifying index, or N if none exists. At most about 17 comparisons are needed per query at N = 100000.",
      "reflection": "What tells you that every label was too small?"
    },
    {
      "id": "P25",
      "number": 25,
      "unit": 5,
      "title": "Overlapping shifts",
      "kind": "lesson",
      "label": "",
      "description": "Each volunteer works from minute A through minute B inclusive. Report how many volunteers are working during each minute from 1 through N.",
      "input": "N and M, then M lines of A B. 1 ≤ N ≤ 200000, 0 ≤ M ≤ 200000, 1 ≤ A ≤ B ≤ N.",
      "output": "N counts, one per line.",
      "sample": {
        "input": "5 3\n2 4\n2 3\n4 5",
        "output": "0\n2\n2\n2\n1",
        "explanation": "At minute 4 one shift has just ended, one continues and another begins. Two are active."
      },
      "marks": [],
      "topic": "Accumulate changes in one slot",
      "tutorial": "A puzzle board has three dials numbered 1 through 3. Multiple turns can affect the same dial. Use `++` to turn it forward once and `--` to turn it back.",
      "example": "#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    vector<int> turns(4, 0);\n    ++turns[2];\n    ++turns[2];\n    --turns[2];\n    --turns[3];\n    for (int dial = 1; dial <= 3; ++dial) {\n        cout << turns[dial] << '\\n';\n    }\n    return 0;\n}",
      "exampleInput": "",
      "exampleOutput": "0\n1\n-1",
      "trace": "The second dial goes from 0 to 1 to 2 and back to 1. Dial 3 ends at −1. When a vector has `n + 2` slots, its highest valid index is `n + 1`.",
      "starter": "#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    // Write your code here.\n    return 0;\n}\n",
      "hint": "Walking through the schedule, when does one volunteer’s presence change the total? Record just those two events.",
      "review": "For each inclusive shift [A, B], add one at A and subtract one at B + 1. Keep an extra slot after the final minute. Scan the minutes once, adding each change to a running total before printing. This takes O(N + M) work, even when all shifts overlap.",
      "reflection": "Trace two intervals that start together and end on different days."
    },
    {
      "id": "P26",
      "number": 26,
      "unit": 6,
      "title": "Crossing the lake",
      "kind": "lesson",
      "label": "",
      "description": "A launch can take one or two hikers per crossing, with combined pack weight at most W. Every pack fits alone. Hikers cannot split packs. How few outbound crossings can get everyone to the far shore?",
      "input": "N W, then N pack weights. 1 ≤ N ≤ 100000, 1 ≤ W ≤ 10⁹. All weights are integers from 1 to W.",
      "output": "Print the minimum number of outbound crossings.",
      "sample": {
        "input": "5 10\n6 4 3 7 8",
        "output": "3",
        "explanation": "Send 8 alone, pair 6 with 4 and pair 7 with 3. Five people cannot fit into two crossings."
      },
      "marks": [],
      "topic": "Keep track of two indices",
      "tutorial": "Two readers are looking at different pages of the same story. An index is simply a number. Changing one reader’s index leaves the other reader’s place untouched.",
      "example": "#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    vector<int> pages = {10, 20, 30, 40, 50};\n    int left = 0, right = 4;\n    ++left;\n    cout << pages[left] << ' ' << pages[right] << '\\n';\n    --right;\n    cout << pages[left] << ' ' << pages[right] << '\\n';\n    return 0;\n}",
      "exampleInput": "",
      "exampleOutput": "20 50\n20 40",
      "trace": "After the first change the indices are 1 and 4. After the second they are 1 and 3. Try moving both readers to index 2. How many distinct pages are they reading then?",
      "starter": "#include <iostream>\n#include <algorithm>\n#include <vector>\nusing namespace std;\n\nint main() {\n    // Read the input and solve the problem.\n    return 0;\n}\n",
      "hint": "Consider the heaviest remaining hiker. If even the lightest companion is too heavy, what must happen?",
      "review": "Sort the weights and consider the two ends. Send the heaviest alone if the lightest cannot fit. Otherwise pair them. To justify the pairing, suppose they had other partners in an optimal plan. Their former partners can fit together because the lighter hiker’s old partner weighs no more than the heaviest. If either was alone, the swap is easier. Each step preserves an optimal solution. Sorting takes O(N log N).",
      "reflection": "Find four weights where pairing the two lightest first wastes a crossing."
    },
    {
      "id": "P27",
      "number": 27,
      "unit": 6,
      "title": "Choose a hand",
      "kind": "lesson",
      "label": "",
      "description": "Can you select cards whose sum equals X? Use each card at most once. Selecting no cards is allowed.",
      "input": "N X with 1 ≤ N ≤ 18 and 0 ≤ X ≤ 100000. Then N integers from 1 to 10000.",
      "output": "Print `YES` or `NO`.",
      "sample": {
        "input": "4 9\n2 3 7 11",
        "output": "YES",
        "explanation": "The cards 2 and 7 add to 9."
      },
      "marks": [],
      "topic": "Read a shared list in a recursive function",
      "tutorial": "A host reads a guest list in reverse order. A recursive function calls itself with a smaller task. `const vector<string>& names` lets each call read the original list without copying or changing it.",
      "example": "#include <iostream>\n#include <string>\n#include <vector>\nusing namespace std;\n\nvoid announce(const vector<string>& names, int count) {\n    if (count == 0) return;\n    cout << names[count - 1] << '\\n';\n    announce(names, count - 1);\n}\n\nint main() {\n    vector<string> names = {\"Ada\", \"Kai\", \"Mia\"};\n    announce(names, 3);\n    return 0;\n}",
      "exampleInput": "",
      "exampleOutput": "Mia\nKai\nAda",
      "trace": "The first call prints index 2 and passes 2 to the next call. The calls with 2 and 1 print indices 1 and 0. At zero the function stops. What order would you get if you moved the print statement after the recursive call?",
      "starter": "#include <iostream>\n#include <vector>\nusing namespace std;\n\nbool possible(const vector<int>& a, int i, int left) {\n    return false; // Add stopping rules and two choices.\n}\n\nint main() {\n    // Write your code here.\n    return 0;\n}\n",
      "hint": "Take the first card. Can you express the question as two smaller questions, one using that card and one ignoring it?",
      "review": "At each card, try skipping it and keeping the target, or taking it and reducing the target by its value. Advance one position either way. Reaching a target of zero succeeds. Running out of cards or going below zero fails because every card is positive. This search branches twice per card, so at most 2¹⁸ = 262144 complete choices are examined. That explains the small limit.",
      "reflection": "How many complete branches are there for ten cards?"
    },
    {
      "id": "P28",
      "number": 28,
      "unit": 6,
      "title": "The change machine",
      "kind": "lesson",
      "label": "",
      "description": "A machine dispenses coins worth 1, 3 and 4 cents. It has unlimited coins of each kind. Return exactly X cents with as few coins as possible.",
      "input": "One integer X from 0 to 100000.",
      "output": "Minimum number of coins.",
      "sample": {
        "input": "10",
        "output": "3",
        "explanation": "4 + 3 + 3 makes 10 with three coins. Two coins can total at most 8."
      },
      "marks": [],
      "topic": "Guard an index before looking back",
      "tutorial": "A weather station reports the temperature from three days earlier, if a reading exists. Check the index before subtracting an offset and using the result to access a vector.",
      "example": "#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    vector<int> degrees = {17, 21, 19, 18, 24};\n    for (int i = 0; i < 5; ++i) {\n        if (i >= 3) {\n            cout << degrees[i - 3] << '\\n';\n        }\n    }\n    return 0;\n}",
      "exampleInput": "",
      "exampleOutput": "17\n21",
      "trace": "At indices 0, 1 and 2 there is no reading three days earlier. At index 3 the lookup uses slot 0 for the first time. Try looking back two days instead. Which two numbers in the code need to change?",
      "starter": "#include <iostream>\n#include <algorithm>\n#include <vector>\nusing namespace std;\n\nint main() {\n    // Write your code here.\n    return 0;\n}\n",
      "hint": "Begin with the option of adding a 1. Consider a 3 only if i ≥ 3 and a 4 only if i ≥ 4.",
      "review": "For 6 cents, starting with 4 takes three coins but two 3s are better. Instead let best[i] be the minimum coins for amount i. Start with best[0] = 0. For each i, try each denomination d ≤ i as the last coin. Pick the smallest best[i − d] + 1. Every valid solution has one such last coin. This reuses smaller answers and takes O(X) time.",
      "reflection": "Which amount defeats the largest-first strategy with coins 1, 3 and 4?"
    },
    {
      "id": "P29",
      "number": 29,
      "unit": 6,
      "title": "Rest days",
      "kind": "lesson",
      "label": "",
      "description": "Each day a courier may accept one job or rest. After any job, the following day must be a rest day. The courier starts rested. Find the most money the courier can earn.",
      "input": "N, then N daily payments. 1 ≤ N ≤ 200000. Each payment is an integer from 0 to 10⁹.",
      "output": "Print the maximum total payment.",
      "sample": {
        "input": "5\n6 10 6 1 8",
        "output": "20",
        "explanation": "Taking days 1, 3 and 5 earns 6 + 6 + 8 = 20. Taking the largest job first would rule out both neighbouring jobs."
      },
      "marks": [],
      "topic": "Update two variables in order",
      "tutorial": "A music player remembers the previous and current track numbers. To swap them, save one value before overwriting it. Use a temporary variable whenever a later calculation still needs the original value.",
      "example": "#include <iostream>\nusing namespace std;\n\nint main() {\n    int previous = 7, current = 12;\n    int saved = current;\n    current = previous;\n    previous = saved;\n    cout << previous << ' ' << current << '\\n';\n    return 0;\n}",
      "exampleInput": "",
      "exampleOutput": "12 7",
      "trace": "The first assignment preserves 12. After the second assignment, both track variables hold 7, but `saved` still holds 12. What would happen if you used `previous = current;` for the last assignment?",
      "starter": "#include <iostream>\n#include <algorithm>\nusing namespace std;\n\nint main() {\n    // Write your code here.\n    return 0;\n}\n",
      "hint": "Consider the last day. If you skip it, how many earlier days are available? If you take it, which earlier day cannot be used?",
      "review": "Let best[i] be the most money possible through day i. Resting gives best[i−1]. Working gives best[i−2] plus today’s pay. Keep the larger result. These are the only possibilities, so the rule covers every valid schedule. Only two past values are needed for O(N) time and O(1) extra space.",
      "reflection": "Would taking all odd or all even days always work? Try payments 8, 1, 1, 8."
    },
    {
      "id": "P30",
      "number": 30,
      "unit": 6,
      "title": "Escape the maze",
      "kind": "lesson",
      "label": "",
      "description": "Walk from the top-left cell to the bottom-right cell in as few moves as possible. Move up, down, left or right through dots. Walls are impassable.",
      "input": "N M and N rows of M characters, each `.` or `#`. Both endpoints are open. 1 ≤ N, M ≤ 300.",
      "output": "The fewest moves, or −1 if the goal is unreachable.",
      "sample": {
        "input": "3 3\n..#\n...\n.#.",
        "output": "4",
        "explanation": "Right, down, right, down reaches the goal in four steps. Four moves are necessary to change row and column by two each."
      },
      "marks": [],
      "topic": "Use a queue of pairs",
      "tutorial": "A print shop receives orders for letters on a sign. A `vector<string>` stores the lines. In `sign[row][column]`, the first index selects a line and the second selects a letter. A `pair<int, int>` holds one order, and a `queue` serves the oldest order first.",
      "example": "#include <iostream>\n#include <queue>\n#include <string>\n#include <utility>\n#include <vector>\nusing namespace std;\n\nint main() {\n    vector<string> sign = {\"CAT\", \"DOG\"};\n    queue<pair<int, int>> orders;\n    orders.push({1, 0});\n    orders.push({0, 2});\n\n    while (!orders.empty()) {\n        auto order = orders.front();\n        orders.pop();\n        int row = order.first;\n        int column = order.second;\n        cout << sign[row][column] << '\\n';\n    }\n    return 0;\n}",
      "exampleInput": "",
      "exampleOutput": "D\nT",
      "trace": "The loop checks that the queue has an order. `front()` reads it and `pop()` removes it. With `auto`, C++ infers the type of the copied pair. Row 1, column 0 selects D from DOG. Row 0, column 2 selects T from CAT. Try reversing the two calls to `push`.",
      "starter": "#include <iostream>\n#include <string>\n#include <vector>\n#include <queue>\n#include <utility>\nusing namespace std;\n\nint main() {\n    int n, m;\n    cin >> n >> m;\n    vector<string> board(n);\n    for (int r = 0; r < n; ++r) cin >> board[r];\n    vector<int> dr = {-1, 1, 0, 0};\n    vector<int> dc = {0, 0, -1, 1};\n    vector<vector<int>> dist(n, vector<int>(m, -1));\n    queue<pair<int, int>> q;\n    dist[0][0] = 0;\n    q.push({0, 0});\n    // While the queue has cells, visit each unseen open neighbour.\n    // Print the distance at the goal.\n    return 0;\n}\n",
      "hint": "Visit all cells one move away before cells two moves away. How can you remember the order of discovery?",
      "review": "Use breadth-first search. Set the start distance to zero and all other distances to −1. Take the earliest discovered waiting cell, check each of its four neighbours, skip walls and invalid coordinates, then assign each unseen cell a distance one larger and queue it. Since every move costs one, the first visit is the shortest. The destination stays −1 if unreachable. Time and storage are O(NM).",
      "reflection": "Why mark a cell when it enters the queue?"
    },
    {
      "id": "P31",
      "number": 31,
      "unit": 7,
      "title": "Baby Hop, Giant Hop",
      "kind": "lesson",
      "label": "S1 · Full problem",
      "description": "Each hop moves 1 or K pads in either direction. Start at A and finish at B. T = 1 asks for the fewest hops. T = 2 asks for the second smallest distinct number of hops. Pads are at every integer. Two different routes of the same length count as one length.",
      "input": "Four lines containing A, B, K and T. −10¹⁸ ≤ A, B ≤ 10¹⁸ and 2 ≤ K ≤ 10¹⁸. T is 1 or 2.",
      "output": "One integer for the requested hop count.",
      "sample": {
        "input": "0\n11\n4\n2",
        "output": "5",
        "explanation": "Four hops are possible via 12. Five are possible via 8. Four is best and five is second."
      },
      "marks": [],
      "topic": "Filter values before comparing them",
      "tutorial": "A shop has a discount for members. Only members can use the lower of two prices. Use an `if` to decide whether to call `min` and keep both prices in the same integer type.",
      "example": "#include <iostream>\n#include <algorithm>\nusing namespace std;\n\nint main() {\n    long long price = 3500;\n    long long special;\n    int member;\n    cin >> member >> special;\n    if (member == 1) {\n        price = min(price, special);\n    }\n    cout << price << '\\n';\n    return 0;\n}",
      "exampleInput": "1 2900",
      "exampleOutput": "2900",
      "trace": "The first input is 1, so the program compares the two prices in cents. Try `0 2900` to skip the comparison. Then try `1 4000` to see why the comparison is useful even for a member.",
      "starter": "#include <iostream>\n#include <algorithm>\n#include <cstdlib>\nusing namespace std;\n\nint main() {\n    // Read the input and solve the problem.\n    return 0;\n}\n",
      "hint": "Use the shortest route from problem 20. An out-and-back pair always gives a route two hops longer. Can you do just one hop worse than the best?",
      "review": "Let D = |B − A|, q = D / K and r = D % K. Compare q + r with q + 1 + K − r to find the best. For the next distinct cost, start with best + 2. Test both costs again, ignoring ties with best. If q > 0, also test q − 1 giants with r + K singles. For a net count j of giant hops toward the goal, the cheapest cost is |j| + |D − jK|. Extra cancelling pairs add two. Moving left from q costs K − 1 more per giant removed until zero. Moving right from q + 1 costs K + 1 more per extra giant. Negative j also costs at least K + 1 more than using zero. Thus only q − 1, q and q + 1 can improve the two-step backup. The three candidates take constant work even at 10¹⁸.",
      "reflection": "Why can the second length never be more than two hops above the shortest?"
    },
    {
      "id": "P32",
      "number": 32,
      "unit": 7,
      "title": "Beams of Light",
      "kind": "lesson",
      "label": "J5/S2 · Full problem",
      "description": "A garage has N spots. Each lamp illuminates its own spot P and up to S spots on each side. Lamps can overlap or share a position. Answer whether each requested spot is illuminated by any lamp.",
      "input": "N, L and Q on separate lines. Next come L lines of P S, then Q lines of X. Positions P and X are 1 to N, spread S is 0 to N. 1 ≤ N, Q ≤ 500000 and 0 ≤ L ≤ 500000.",
      "output": "For every query, print `Y` if lit or `N` if dark, one per line.",
      "sample": {
        "input": "10\n3\n4\n8 0\n1 1\n4 2\n4\n10\n7\n1",
        "output": "Y\nN\nN\nY",
        "explanation": "Spots 4 and 1 are lit. Spot 10 lies beyond every beam. Spot 7 lies between two beams."
      },
      "marks": [],
      "topic": "Read many values efficiently",
      "tutorial": "A sensor sends a batch of readings. Place both stream settings before the first read. `ios::sync_with_stdio(false)` lets C++ streams buffer independently of C streams. `cin.tie(nullptr)` stops a read from automatically flushing `cout` first.",
      "example": "#include <iostream>\nusing namespace std;\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n\n    int count;\n    cin >> count;\n    for (int i = 0; i < count; ++i) {\n        int reading;\n        cin >> reading;\n        cout << reading * 2 << '\\n';\n    }\n    return 0;\n}",
      "exampleInput": "3\n8 10 2",
      "exampleOutput": "16\n20\n4",
      "trace": "The first number tells the loop to read three values. The stream settings leave the answers unchanged. Their benefit becomes noticeable with large batches. Use `cin` and `cout` consistently when these settings are enabled.",
      "starter": "#include <iostream>\n#include <algorithm>\n#include <vector>\nusing namespace std;\n\nint main() {\n    // Read the input and solve the problem.\n    return 0;\n}\n",
      "hint": "Combine the clipped lamp endpoints in problem 21 with the shift events in problem 25.",
      "review": "Record +1 at the first illuminated spot and −1 just after the last one, clipping to the garage first. Accumulate the changes from left to right. A positive total means that at least one lamp is active. Save the result for each spot so repeated questions take one lookup. Two changes per lamp, one scan and one lookup per query give O(N + L + Q) time and O(N) storage.",
      "reflection": "Why does ending a beam at N not cause an invalid access?"
    },
    {
      "id": "P33",
      "number": 33,
      "unit": 7,
      "title": "Common Card Choice",
      "kind": "lesson",
      "label": "S3 · Small decision version",
      "description": "Alice and Bob each take at least one card. Each card goes to Alice, Bob or neither. They win if their two hand totals share a divisor greater than 1. Decide whether they can win. This small version asks for a decision only.",
      "input": "N, then N positive integers. 2 ≤ N ≤ 10 and every value is at most 100.",
      "output": "Print `YES` if they can win, otherwise `NO`.",
      "sample": {
        "input": "4\n1 1 1 1",
        "output": "YES",
        "explanation": "Give two cards to each person. Their sums are both 2, although no pair of individual cards shares a divisor greater than 1."
      },
      "marks": [],
      "topic": "Return a decision from a function",
      "tutorial": "A booking desk tries two rooms in order. A function with return type `bool` can answer whether a room has enough seats. The operator `||` tries the second room only if the first one fails.",
      "example": "#include <iostream>\nusing namespace std;\n\nbool fits(int seats, int guests) {\n    cout << \"Checking \" << seats << '\\n';\n    return seats >= guests;\n}\n\nint main() {\n    if (fits(12, 8) || fits(20, 8)) {\n        cout << \"Room available\\n\";\n    }\n    return 0;\n}",
      "exampleInput": "",
      "exampleOutput": "Checking 12\nRoom available",
      "trace": "There is only one checking line. The first room has enough seats for eight guests, so C++ skips the second call. Change the party size in both calls to 15. Which room will fit now?",
      "starter": "#include <iostream>\n#include <numeric>\n#include <vector>\nusing namespace std;\n\nint main() {\n    // Write your code here.\n    return 0;\n}\n",
      "hint": "After deciding the fate of the first card, what three options remain for each later card? You only need to remember the two totals and the next card.",
      "review": "Search three branches per card. At the end, check that both sums are positive and their greatest common divisor exceeds one. The cards are positive, so a positive sum guarantees a nonempty hand. With at most ten cards there are at most 3¹⁰ = 59049 assignments. The full S3 also asks for indices and has a separate hidden-values case.",
      "reflection": "Why must you include the option to leave a card unused? Try the values 2, 2, 1."
    },
    {
      "id": "P34",
      "number": 34,
      "unit": 7,
      "title": "Fixed minecarts",
      "kind": "lesson",
      "label": "S4 · Small N, K = 0",
      "description": "A cart at the right end may finish, or move to a last-in, first-out side track. The top side cart may return to the right end. Finished carts cannot return. The first to finish will be the rightmost in the sorted row. Find the least side capacity for a nondecreasing final row. No extra gems are available.",
      "input": "N K with 1 ≤ N ≤ 5000 and K = 0. Then N gem counts from 0 to 1000000.",
      "output": "Minimum side-track capacity.",
      "sample": {
        "input": "4 0\n5 0 4 0",
        "output": "3",
        "explanation": "The 5 must finish first. All three carts to its right are smaller and must be put aside."
      },
      "marks": [],
      "topic": "Save and undo changes with a `stack`",
      "tutorial": "A drawing app keeps a stack of previous brush colours. `push` adds a colour on top, `top` reads the most recently added colour and `pop` removes it. Test `empty()` before reading the top.",
      "example": "#include <iostream>\n#include <stack>\n#include <string>\nusing namespace std;\n\nint main() {\n    stack<string> history;\n    history.push(\"blue\");\n    history.push(\"green\");\n    cout << history.size() << '\\n';\n    if (!history.empty()) {\n        cout << history.top() << '\\n';\n        history.pop();\n    }\n    cout << history.size() << '\\n';\n    return 0;\n}",
      "exampleInput": "",
      "exampleOutput": "2\ngreen\n1",
      "trace": "The stack starts with two colours. The most recent one is green. Removing it leaves just one colour. Add another guarded call to `top()` to check which one remains.",
      "starter": "#include <iostream>\n#include <algorithm>\n#include <vector>\n#include <stack>\nusing namespace std;\n\nint main() {\n    // Read the input and solve the problem.\n    return 0;\n}\n",
      "hint": "Choose one cart. When it finishes, where must the strictly smaller carts originally to its right be?",
      "review": "Count the strictly smaller carts to the right of each cart. The required capacity is the maximum of these counts. The count is a lower bound because unprocessed carts keep their relative order if you read the main row followed by the side track from top to bottom. To achieve the bound, repeatedly pick the rightmost largest remaining cart, store everything to its right, finish it and restore the stored carts. Only strictly smaller carts are stored. Counting all pairs costs O(N²), enough for this restricted case.",
      "reflection": "Why do equally loaded carts not need to pass one another?"
    },
    {
      "id": "P35",
      "number": 35,
      "unit": 7,
      "title": "On the Fence",
      "kind": "lesson",
      "label": "S5 · K = NM only",
      "description": "Build one fence connected by horizontal or vertical steps. It must include (R,C). A non-fence cell is outside if it can reach an edge through non-fence cells, including diagonal moves. Other non-fence cells are inside. Maximize the inside count with at most K blocks.",
      "input": "T from 1 to 1000, then T lines N M K R C. 1 ≤ N, M ≤ 10⁹. K = N × M. Coordinates are valid and 1-based.",
      "output": "One maximum per test case, on separate lines.",
      "sample": {
        "input": "2\n5 5 25 3 3\n3 6 18 2 4",
        "output": "7\n3",
        "explanation": "A 5 × 5 border leaves 9 interior cells. Two are used to reach the centre, leaving 7. A 3 × 6 border leaves 4 and the required cell uses one."
      },
      "marks": [],
      "topic": "Match the types of `max` arguments",
      "tutorial": "A mobile plan includes a data allowance. Find how many bytes exceed the allowance. Use `long long` for both amounts. The literal `0LL` gives `max` a zero of the same type as the subtraction.",
      "example": "#include <iostream>\n#include <algorithm>\nusing namespace std;\n\nint main() {\n    long long used, allowance;\n    cin >> used >> allowance;\n    long long extra = max(0LL, used - allowance);\n    cout << extra << '\\n';\n    return 0;\n}",
      "exampleInput": "4000000000 5000000000",
      "exampleOutput": "0",
      "trace": "The difference is −1,000,000,000 bytes. Comparing it with zero gives zero extra bytes. Reverse the inputs to test a positive difference. A plain `0` has type `int`, which conflicts with the `long long` expression in this call.",
      "starter": "#include <iostream>\n#include <algorithm>\nusing namespace std;\n\nint main() {\n    // Read the input and solve the problem.\n    return 0;\n}\n",
      "hint": "Imagine a fence along the whole border. How many interior cells does it cost to connect the required cell to its nearest edge?",
      "review": "There are max(0, N − 2) × max(0, M − 2) interior positions. Subtract min(R − 1, N − R, C − 1, M − C). Let d be the required cell’s distance to the edge. Build the border plus a shortest connection to it. Exactly d interior cells are lost. For an upper bound, group cells by distance to an edge. In every layer from 1 to d, at least one cell cannot count toward the inside total. If the fence reaches that layer, a fence cell is lost. If it does not, connectivity to the required cell forces the entire fence deeper, so cells there can escape directly to an edge. This proves optimality only for the stated budget.",
      "reflection": "How does the required cell change the answer when it is already on the edge?"
    },
    {
      "id": "P36",
      "number": 36,
      "unit": 8,
      "title": "Relay vans",
      "kind": "contest",
      "label": "",
      "description": "A race needs to transport R runners and V volunteers together. Each van has S passenger seats. How many vans are needed if every passenger must have a seat? A partially filled van counts as one van.",
      "input": "Three lines containing R, V and S. 1 ≤ R ≤ 10⁹, 0 ≤ V ≤ 10⁹ and 1 ≤ S ≤ 10⁹.",
      "output": "The minimum number of vans.",
      "sample": {
        "input": "12\n5\n8",
        "output": "3",
        "explanation": "Seventeen people fill two vans and still need one seat, so three vans are required."
      },
      "marks": [
        {
          "points": 5,
          "constraints": "R + V is a multiple of S."
        },
        {
          "points": 5,
          "constraints": "R, V and S are at most 100."
        },
        {
          "points": 5,
          "constraints": "No additional restrictions."
        }
      ]
    },
    {
      "id": "P37",
      "number": 37,
      "unit": 8,
      "title": "The cheering section",
      "kind": "contest",
      "label": "",
      "description": "A row of spectators stands or sits. A cheering section is a maximal group of consecutive standing spectators. Report the number of sections and the size of the largest. A seated spectator separates sections.",
      "input": "A single string of length 1 to 100000. S means standing and D means seated.",
      "output": "Two integers separated by a space. Print 0 0 when nobody stands.",
      "sample": {
        "input": "SSDSSSDS",
        "output": "3 3",
        "explanation": "There are groups of sizes 2, 3 and 1."
      },
      "marks": [
        {
          "points": 5,
          "constraints": "At most one section."
        },
        {
          "points": 5,
          "constraints": "At most 100 spectators."
        },
        {
          "points": 5,
          "constraints": "No additional restrictions."
        }
      ]
    },
    {
      "id": "P38",
      "number": 38,
      "unit": 8,
      "title": "Balanced pairs",
      "kind": "contest",
      "label": "",
      "description": "An even number of runners must be split into pairs. Each runner appears in exactly one pair. A pair’s time is the sum of its two runners’ times. Make the slowest pair as fast as possible.",
      "input": "An even N from 2 to 100000 followed by N integer times from 1 to 10⁹.",
      "output": "The smallest possible value of the largest pair time.",
      "sample": {
        "input": "6\n8 2 6 3 5 4",
        "output": "10",
        "explanation": "Pair 8 with 2, 6 with 3, and 5 with 4. The largest sum is 10. The 8 cannot get a partner faster than 2."
      },
      "marks": [
        {
          "points": 4,
          "constraints": "N ≤ 4."
        },
        {
          "points": 5,
          "constraints": "N ≤ 1000."
        },
        {
          "points": 6,
          "constraints": "No additional restrictions."
        }
      ]
    },
    {
      "id": "P39",
      "number": 39,
      "unit": 8,
      "title": "The busiest minute",
      "kind": "contest",
      "label": "",
      "description": "Race officials record the first and last minute each visitor is in the finish area. Both minutes count. Find the earliest minute with the largest crowd. If there are no visitors, the crowd is zero in every minute.",
      "input": "N M with 1 ≤ N ≤ 500000 and 0 ≤ M ≤ 500000, then M lines A B with 1 ≤ A ≤ B ≤ N.",
      "output": "Two space-separated integers, the earliest busiest minute and the crowd at that time.",
      "sample": {
        "input": "8 4\n1 4\n3 5\n4 6\n6 7",
        "output": "4 3",
        "explanation": "Visitors 1, 2 and 3 all attend minute 4. No other minute has three visitors."
      },
      "marks": [
        {
          "points": 3,
          "constraints": "M ≤ 1."
        },
        {
          "points": 5,
          "constraints": "N and M are at most 1000."
        },
        {
          "points": 7,
          "constraints": "No additional restrictions."
        }
      ]
    },
    {
      "id": "P40",
      "number": 40,
      "unit": 8,
      "title": "Broken boardwalk",
      "kind": "contest",
      "label": "",
      "description": "A runner starts on plank 1 and must finish on plank N. Each move goes forward by one or two planks. Landing on a sound plank costs its listed energy. A broken plank, marked −1, may be jumped over but cannot be landed on. The start costs nothing.",
      "input": "N from 2 to 200000 followed by N integers. The first is 0. The last is nonnegative. All numbers are from −1 to 10⁹.",
      "output": "The minimum total energy needed, or −1 if the finish is unreachable.",
      "sample": {
        "input": "6\n0 4 1 -1 2 5",
        "output": "8",
        "explanation": "The route 1 → 3 → 5 → 6 costs 1 + 2 + 5 = 8. Plank 4 is broken."
      },
      "marks": [
        {
          "points": 3,
          "constraints": "N ≤ 20 and no planks are broken."
        },
        {
          "points": 4,
          "constraints": "N ≤ 20."
        },
        {
          "points": 3,
          "constraints": "No planks are broken."
        },
        {
          "points": 5,
          "constraints": "No additional restrictions."
        }
      ]
    }
  ]
};
