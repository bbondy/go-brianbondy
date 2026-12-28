// Loaded only when a learner asks to see a worked solution.
export const solutions = {
  1: [
    {
      title: "Leave out the slowest runner",
      note: "Every possible team leaves one runner out. Subtracting the largest time gives the fastest team, even when two runners tie for slowest.",
      cost: "O(1) time and space",
      code: String.raw`#include <algorithm>
#include <iostream>
using namespace std;

int main() {
    int a, b, c, d, record;
    cin >> a >> b >> c >> d >> record;

    int team = a + b + c + d - max({a, b, c, d});
    if (team < record) {
        cout << "WIN " << record - team << '\n';
    } else if (team == record) {
        cout << "TIE 0\n";
    } else {
        cout << "MISS " << team - record << '\n';
    }
    return 0;
}`,
    },
    {
      title: "Compare every possible team",
      note: "With four runners there are exactly four teams of three. List all four totals and choose the smallest. This works directly from the definition of the problem.",
      cost: "O(1) time and space",
      code: String.raw`#include <algorithm>
#include <cstdlib>
#include <iostream>
using namespace std;

int main() {
    int a, b, c, d, record;
    cin >> a >> b >> c >> d >> record;

    int best = min({a + b + c, a + b + d,
                    a + c + d, b + c + d});
    if (best < record) cout << "WIN ";
    else if (best > record) cout << "MISS ";
    else cout << "TIE ";
    cout << abs(best - record) << '\n';
    return 0;
}`,
    },
  ],
  2: [
    {
      title: "Convert everything to minutes",
      note: "Count from midnight, then split the total back into hours and minutes. Taking the hour modulo 24 discards complete days.",
      cost: "O(1) time and space",
      code: String.raw`#include <iostream>
using namespace std;

int main() {
    int hour, minute, duration;
    cin >> hour >> minute >> duration;

    int total = hour * 60 + minute + duration;
    cout << (total / 60) % 24 << ' ' << total % 60 << '\n';
    return 0;
}`,
    },
    {
      title: "Carry an extra hour",
      note: "Split the journey into whole hours and leftover minutes. Adding two minute values below 60 can produce at most one carry. Wrap the hour after adding that carry.",
      cost: "O(1) time and space",
      code: String.raw`#include <iostream>
using namespace std;

int main() {
    int hour, minute, duration;
    cin >> hour >> minute >> duration;

    hour += duration / 60;
    minute += duration % 60;
    if (minute >= 60) {
        minute -= 60;
        ++hour;
    }
    cout << hour % 24 << ' ' << minute << '\n';
    return 0;
}`,
    },
  ],
  3: [
    {
      title: "Number the spreads",
      note: "Page 1 is on spread zero. Each turn changes the spread number by one. Divide the two page numbers separately so odd and even last pages both work.",
      cost: "O(1) time and space",
      code: String.raw`#include <algorithm>
#include <iostream>
using namespace std;

int main() {
    int pages, target;
    cin >> pages >> target;

    int spread = target / 2;
    int last = pages / 2;
    cout << min(spread, last - spread) << '\n';
    return 0;
}`,
    },
  ],
  4: [
    {
      title: "Count the shared markers",
      note: "The shared stretch runs from the later start through the earlier finish. Add one to include both endpoints. A negative count means the stretches are disjoint.",
      cost: "O(1) time and space",
      code: String.raw`#include <algorithm>
#include <iostream>
using namespace std;

int main() {
    int a, b, c, d;
    cin >> a >> b >> c >> d;

    int first = max(a, c);
    int last = min(b, d);
    cout << max(0, last - first + 1) << '\n';
    return 0;
}`,
    },
  ],
  5: [
    {
      title: "Price the groups and the remainder",
      note: "Each full group can be bought as singles or as a bundle. For the leftover tickets, one extra bundle may still be cheaper than buying them individually.",
      cost: "O(1) time and space",
      code: String.raw`#include <algorithm>
#include <iostream>
using namespace std;

int main() {
    int n, k, single, bundle;
    cin >> n >> k >> single >> bundle;

    int full = (n / k) * min(k * single, bundle);
    int leftover = min((n % k) * single, bundle);
    cout << full + leftover << '\n';
    return 0;
}`,
    },
    {
      title: "Compare three shopping plans",
      note: "Each bundle that replaces a full group of singles changes the price by the same amount. The best plan therefore uses no bundles, as many as fit, or one more bundle to cover the remainder.",
      cost: "O(1) time and space",
      code: String.raw`#include <algorithm>
#include <iostream>
using namespace std;

int main() {
    int n, k, a, b;
    cin >> n >> k >> a >> b;

    int singles = n * a;
    int mixed = (n / k) * b + (n % k) * a;
    int bundles = ((n + k - 1) / k) * b;
    cout << min({singles, mixed, bundles}) << '\n';
    return 0;
}`,
    },
  ],
  6: [
    {
      title: "Save the fastest lap so far",
      note: "The first lap sets a record. Update both the record count and lap number only on a strictly faster time. That keeps the earliest lap when times tie.",
      cost: "O(N) time and O(1) extra space",
      code: String.raw`#include <iostream>
using namespace std;

int main() {
    int n, best;
    cin >> n >> best;
    int records = 1;
    int fastestLap = 1;

    for (int lap = 2; lap <= n; ++lap) {
        int time;
        cin >> time;
        if (time < best) {
            best = time;
            fastestLap = lap;
            ++records;
        }
    }
    cout << records << ' ' << fastestLap << '\n';
    return 0;
}`,
    },
  ],
  7: [
    {
      title: "Compare adjacent laps",
      note: "A positive difference is an improvement. Update the previous time after every comparison, including ties and slower laps.",
      cost: "O(N) time and O(1) extra space",
      code: String.raw`#include <algorithm>
#include <iostream>
using namespace std;

int main() {
    int n, previous;
    cin >> n >> previous;
    int count = 0, largest = 0;

    for (int lap = 2; lap <= n; ++lap) {
        int current;
        cin >> current;
        int gain = previous - current;
        if (gain > 0) {
            ++count;
            largest = max(largest, gain);
        }
        previous = current;
    }
    cout << count << ' ' << largest << '\n';
    return 0;
}`,
    },
  ],
  8: [
    {
      title: "Count strictly faster times",
      note: "Keep the times until the position is announced. Subtract one from the position to find the vector index. Each strictly smaller time moves the runner down one rank.",
      cost: "O(N) time and O(N) space",
      code: String.raw`#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> times(n);
    for (int i = 0; i < n; ++i) cin >> times[i];

    int position;
    cin >> position;
    int target = times[position - 1];
    int rank = 1;
    for (int time : times) {
        if (time < target) ++rank;
    }
    cout << rank << '\n';
    return 0;
}`,
    },
  ],
  9: [
    {
      title: "Stop at the winning rally",
      note: "After each point, test the score and the lead. The sum of the scores gives the rally number. Returning immediately ignores rallies from later games.",
      cost: "O(N) time and O(1) extra space",
      code: String.raw`#include <iostream>
using namespace std;

int main() {
    int a = 0, b = 0;
    char point;
    while (cin >> point) {
        if (point == 'A') ++a;
        else ++b;

        if (a >= 4 && a >= b + 2) {
            cout << "A " << a + b << '\n';
            return 0;
        }
        if (b >= 4 && b >= a + 2) {
            cout << "B " << a + b << '\n';
            return 0;
        }
    }
    cout << "PLAY\n";
    return 0;
}`,
    },
  ],
  10: [
    {
      title: "Keep two distinct times",
      note: "Start both places above the largest legal time. A new gold pushes the old gold into silver. A tie for gold leaves both places unchanged.",
      cost: "O(N) time and O(1) extra space",
      code: String.raw`#include <iostream>
using namespace std;

int main() {
    int n;
    cin >> n;
    const int missing = 100001;
    int gold = missing, silver = missing;
    for (int i = 0; i < n; ++i) {
        int time;
        cin >> time;
        if (time < gold) {
            silver = gold;
            gold = time;
        } else if (time > gold && time < silver) {
            silver = time;
        }
    }

    if (silver == missing) cout << -1 << '\n';
    else cout << silver << '\n';
    return 0;
}`,
    },
  ],
  11: [
    {
      title: "Pick the winner twice",
      note: "Scan candidates in number order, replacing the leader only for a strictly larger count. Repeat with the winner excluded. At equal votes the runner-up wins only if their number is smaller.",
      cost: "O(N) time and O(1) extra space",
      code: String.raw`#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> votes(10, 0);
    for (int i = 0; i < n; ++i) {
        int id;
        cin >> id;
        ++votes[id];
    }

    int winner = 0;
    for (int id = 1; id < 10; ++id) {
        if (votes[id] > votes[winner]) winner = id;
    }
    int runner = -1;
    for (int id = 0; id < 10; ++id) {
        if (id == winner) continue;
        if (runner == -1 || votes[id] > votes[runner]) runner = id;
    }
    int needed = votes[winner] - votes[runner];
    if (runner > winner) ++needed;
    cout << winner << ' ' << needed << '\n';
    return 0;
}`,
    },
    {
      title: "Sort a scoreboard",
      note: "Use a pair for each candidate. Sorting pairs compares their first values, then breaks ties with the second. Negative vote counts put the most popular candidate first. Sorting ten entries takes a fixed amount of work.",
      cost: "O(N) time and O(1) extra space",
      code: String.raw`#include <algorithm>
#include <iostream>
#include <utility>
#include <vector>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<pair<int, int>> board;
    for (int id = 0; id < 10; ++id) board.push_back({0, id});
    for (int i = 0; i < n; ++i) {
        int id;
        cin >> id;
        --board[id].first;
    }

    sort(board.begin(), board.end());
    int winner = board[0].second;
    int runner = board[1].second;
    int gap = board[1].first - board[0].first;
    if (runner > winner) ++gap;
    cout << winner << ' ' << gap << '\n';
    return 0;
}`,
    },
  ],
  12: [
    {
      title: "Look from the finish line",
      note: "Scan right to left. A spectator can see exactly when their height exceeds every height already visited. The initial maximum is zero because all heights are positive.",
      cost: "O(N) time and O(N) space",
      code: String.raw`#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> heights(n);
    for (int i = 0; i < n; ++i) cin >> heights[i];

    int tallest = 0, visible = 0;
    for (int i = n - 1; i >= 0; --i) {
        if (heights[i] > tallest) {
            ++visible;
            tallest = heights[i];
        }
    }
    cout << visible << '\n';
    return 0;
}`,
    },
    {
      title: "Remove blocked spectators as they arrive",
      note: "Keep the heights of people who can still see. A new arrival blocks every equal or shorter person at the end. Each height enters and leaves at most once, and at most 300 distinct heights can remain.",
      cost: "O(N) time and at most 300 stored heights",
      code: String.raw`#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> visible;
    for (int i = 0; i < n; ++i) {
        int height;
        cin >> height;
        while (!visible.empty() && visible.back() <= height) {
            visible.pop_back();
        }
        visible.push_back(height);
    }
    cout << visible.size() << '\n';
    return 0;
}`,
    },
  ],
  13: [
    {
      title: "Buy the cheapest tickets first",
      note: "For any given number of students, the cheapest way to take that many is to buy the lowest fares. Once the next fare exceeds the remaining budget, every later fare is too expensive.",
      cost: "O(N log N) time and O(N) space",
      code: String.raw`#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    long long budget;
    cin >> n >> budget;
    vector<int> fares(n);
    for (int& fare : fares) cin >> fare;
    sort(fares.begin(), fares.end());

    int students = 0;
    for (int fare : fares) {
        if (fare > budget) break;
        budget -= fare;
        ++students;
    }
    cout << students << '\n';
    return 0;
}`,
    },
  ],
  14: [
    {
      title: "Check neighbours in sorted order",
      note: "If another time lies between two finish times, at least one of the smaller gaps is no larger than the original gap. Sorting also puts equal times together.",
      cost: "O(N log N) time and O(N) space",
      code: String.raw`#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> times(n);
    for (int& time : times) cin >> time;
    sort(times.begin(), times.end());

    int best = times[1] - times[0];
    for (int i = 2; i < n; ++i) {
        best = min(best, times[i] - times[i - 1]);
    }
    cout << best << '\n';
    return 0;
}`,
    },
  ],
  15: [
    {
      title: "Join two runs of wins",
      note: "At a loss, save the run that just ended. At each position you can join that saved run to the current one by changing the loss between them. Before the first loss, count only real wins.",
      cost: "O(N) time and O(1) extra space",
      code: String.raw`#include <algorithm>
#include <iostream>
using namespace std;

int main() {
    int before = 0, current = 0, best = 0;
    bool seenLoss = false;
    char game;
    while (cin >> game) {
        if (game == 'W') {
            ++current;
        } else {
            seenLoss = true;
            before = current;
            current = 0;
        }

        int streak = current;
        if (seenLoss) streak += before + 1;
        best = max(best, streak);
    }
    cout << best << '\n';
    return 0;
}`,
    },
    {
      title: "Move the left boundary",
      note: "A valid stretch can contain at most one loss. When a second loss arrives, move the start to the game just after the previous loss. This keeps the longest valid stretch ending at each position.",
      cost: "O(N) time and O(1) extra space",
      code: String.raw`#include <algorithm>
#include <iostream>
using namespace std;

int main() {
    int start = 0, lastLoss = -1, best = 0;
    int end = 0;
    char game;
    while (cin >> game) {
        if (game == 'L') {
            start = lastLoss + 1;
            lastLoss = end;
        }
        best = max(best, end - start + 1);
        ++end;
    }
    cout << best << '\n';
    return 0;
}`,
    },
  ],
  16: [
    {
      title: "Spend spare moves in pairs",
      note: "Walk directly to the target. Any extra moves can be used in out-and-back pairs. A negative or odd number of spare moves makes the trip impossible.",
      cost: "O(1) time and space",
      code: String.raw`#include <cstdlib>
#include <iostream>
using namespace std;

int main() {
    int a, b, moves;
    cin >> a >> b >> moves;

    int spare = moves - abs(b - a);
    if (spare >= 0 && spare % 2 == 0) {
        cout << "YES\n";
    } else {
        cout << "NO\n";
    }
    return 0;
}`,
    },
    {
      title: "Solve for the number of right steps",
      note: "If R steps go right, the remaining N − R go left. The displacement is 2R − N, so twice the number of right steps must equal N + B − A. Check that R is a whole number from 0 through N.",
      cost: "O(1) time and space",
      code: String.raw`#include <iostream>
using namespace std;

int main() {
    long long a, b, n;
    cin >> a >> b >> n;

    long long twiceRight = n + b - a;
    bool possible = twiceRight % 2 == 0
                 && twiceRight >= 0
                 && twiceRight <= 2 * n;
    cout << (possible ? "YES" : "NO") << '\n';
    return 0;
}`,
    },
  ],
  17: [
    {
      title: "Visit each pair once",
      note: "Let the second index start one position after the first. That excludes self-pairs and reversed duplicates. A single greatest-common-divisor test covers all shared divisors.",
      cost: "O(N² log V) time for maximum card value V and O(N) space",
      code: String.raw`#include <iostream>
#include <numeric>
#include <vector>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> cards(n);
    for (int& card : cards) cin >> card;

    int partners = 0;
    for (int i = 0; i < n; ++i) {
        for (int j = i + 1; j < n; ++j) {
            if (gcd(cards[i], cards[j]) > 1) ++partners;
        }
    }
    cout << partners << '\n';
    return 0;
}`,
    },
  ],
  18: [
    {
      title: "List the six possible splits",
      note: "With three cards, at least one hand has exactly one card. Test the three pairs of single cards, then the three ways to split all the cards between two players.",
      cost: "Six GCD checks and O(1) space",
      code: String.raw`#include <iostream>
#include <numeric>
using namespace std;

int main() {
    long long a, b, c;
    cin >> a >> b >> c;

    bool two = gcd(a, b) > 1 || gcd(a, c) > 1 || gcd(b, c) > 1;
    bool three = gcd(a, b + c) > 1
              || gcd(b, a + c) > 1
              || gcd(c, a + b) > 1;
    cout << (two || three ? "YES" : "NO") << '\n';
    return 0;
}`,
    },
  ],
  19: [
    {
      title: "Bound the tallest column",
      note: "The smallest podium uses six blocks. With height limit H the biggest podium holds H + (H − 1) + (H − 2) blocks. The first H that fits is the ceiling of N divided by 3, plus 1. Any excess of one or two blocks can be removed from the shorter columns.",
      cost: "O(1) time and space",
      code: String.raw`#include <iostream>
using namespace std;

int main() {
    long long n;
    cin >> n;
    if (n < 6) {
        cout << -1 << '\n';
    } else {
        long long height = (n + 2) / 3 + 1;
        cout << height << '\n';
    }
    return 0;
}`,
    },
  ],
  20: [
    {
      title: "Compare stopping short with overshooting",
      note: "After taking as many giant hops as fit, either cover the remainder with single hops or take one more giant hop and return. Any giant landing farther away costs more.",
      cost: "O(1) time and space",
      code: String.raw`#include <algorithm>
#include <cstdlib>
#include <iostream>
using namespace std;

int main() {
    long long a, b, k;
    int type;
    cin >> a >> b >> k >> type;

    long long distance = abs(b - a);
    long long jumps = distance / k;
    long long left = distance % k;
    long long stopShort = jumps + left;
    long long goPast = jumps + 1 + (k - left);
    cout << min(stopShort, goPast) << '\n';
    return 0;
}`,
    },
  ],
  21: [
    {
      title: "Mark each lit spot",
      note: "Clip each beam to the lot. Marking an already lit spot is harmless. At these small limits, even a lamp that lights the entire lot visits at most 50 spots.",
      cost: "O(N + N × L + Q) time and O(N) space",
      code: String.raw`#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, lamps, queries;
    cin >> n >> lamps >> queries;
    vector<int> lit(n + 1, 0);
    for (int i = 0; i < lamps; ++i) {
        int p, s;
        cin >> p >> s;
        int first = max(1, p - s);
        int last = min(n, p + s);
        for (int x = first; x <= last; ++x) lit[x] = 1;
    }
    while (queries--) {
        int x;
        cin >> x;
        cout << (lit[x] ? 'Y' : 'N') << '\n';
    }
    return 0;
}`,
    },
    {
      title: "Test the distance to each lamp",
      note: "Store the lamps and answer each question directly. A spot is lit as soon as a lamp reaches it. This also fits the small limits and uses space proportional to the number of lamps.",
      cost: "O(L + Q × (L + 1)) time and O(L) space",
      code: String.raw`#include <cstdlib>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, lamps, queries;
    cin >> n >> lamps >> queries;
    vector<int> position(lamps), spread(lamps);
    for (int i = 0; i < lamps; ++i) {
        cin >> position[i] >> spread[i];
    }

    while (queries--) {
        int x;
        cin >> x;
        bool found = false;
        for (int i = 0; i < lamps; ++i) {
            if (abs(x - position[i]) <= spread[i]) {
                found = true;
                break;
            }
        }
        cout << (found ? 'Y' : 'N') << '\n';
    }
    return 0;
}`,
    },
  ],
  22: [
    {
      title: "Subtract two running totals",
      note: "The total through day R includes everything before day L. Subtract the total through L − 1 to leave exactly the requested days. Slot zero handles a range that starts on day 1.",
      cost: "O(N + Q) time and O(N) space",
      code: String.raw`#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, queries;
    cin >> n >> queries;
    vector<long long> total(n + 1, 0);
    for (int day = 1; day <= n; ++day) {
        int distance;
        cin >> distance;
        total[day] = total[day - 1] + distance;
    }
    while (queries--) {
        int left, right;
        cin >> left >> right;
        cout << total[right] - total[left - 1] << '\n';
    }
    return 0;
}`,
    },
  ],
  23: [
    {
      title: "Slide the festival forward",
      note: "When the festival shifts one day, one profit leaves and one enters. Start with a real window so an all-negative forecast still picks a date. Keep the earliest date by updating only on a strict improvement.",
      cost: "O(N) time and O(N) space",
      code: String.raw`#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, k;
    cin >> n >> k;
    vector<int> profit(n);
    for (int& value : profit) cin >> value;

    long long sum = 0;
    for (int i = 0; i < k; ++i) sum += profit[i];
    long long best = sum;
    int start = 1;
    for (int i = k; i < n; ++i) {
        sum -= profit[i - k];
        sum += profit[i];
        if (sum > best) {
            best = sum;
            start = i - k + 2;  // Convert the new start to a day number.
        }
    }
    cout << start << ' ' << best << '\n';
    return 0;
}`,
    },
    {
      title: "Look up each block independently",
      note: "Build the same running totals as in the training log. A block of K days ending on day d earns the total through d minus the total through d − K. You can evaluate any block without knowing the previous block’s profit.",
      cost: "O(N) time and O(N) space",
      code: String.raw`#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, k;
    cin >> n >> k;
    vector<long long> total(n + 1, 0);
    for (int day = 1; day <= n; ++day) {
        int value;
        cin >> value;
        total[day] = total[day - 1] + value;
    }

    long long best = total[k];
    int first = 1;
    for (int day = k + 1; day <= n; ++day) {
        long long profit = total[day] - total[day - k];
        if (profit > best) {
            best = profit;
            first = day - k + 1;
        }
    }
    cout << first << ' ' << best << '\n';
    return 0;
}`,
    },
  ],
  24: [
    {
      title: "Search for the left boundary",
      note: "When the middle label is too small, discard it and all earlier labels. Otherwise keep its position as a possible answer and search to its left. The final index N means that every label was too small.",
      cost: "O(N + Q log(N + 1)) time and O(N) space",
      code: String.raw`#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, queries;
    cin >> n >> queries;
    vector<int> seats(n);
    for (int& seat : seats) cin >> seat;

    while (queries--) {
        int x;
        cin >> x;
        int lo = 0, hi = n;
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            if (seats[mid] < x) lo = mid + 1;
            else hi = mid;
        }
        if (lo == n) cout << -1 << '\n';
        else cout << lo + 1 << '\n';
    }
    return 0;
}`,
    },
  ],
  25: [
    {
      title: "Record when shifts start and end",
      note: "A volunteer adds one at the start and leaves just after the final minute. The running total of these changes is the current number working. Reserve an extra slot for shifts ending at N.",
      cost: "O(N + M) time and O(N) space",
      code: String.raw`#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, shifts;
    cin >> n >> shifts;
    vector<int> change(n + 2, 0);
    for (int i = 0; i < shifts; ++i) {
        int first, last;
        cin >> first >> last;
        ++change[first];
        --change[last + 1];
    }

    int working = 0;
    for (int minute = 1; minute <= n; ++minute) {
        working += change[minute];
        cout << working << '\n';
    }
    return 0;
}`,
    },
  ],
  26: [
    {
      title: "Pair the heaviest and lightest",
      note: "If even the lightest pack cannot share the boat with the heaviest, the heaviest must go alone. Otherwise pair them. If they had other partners, those two partners can still fit together.",
      cost: "O(N log N) time and O(N) space",
      code: String.raw`#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, limit;
    cin >> n >> limit;
    vector<int> packs(n);
    for (int& weight : packs) cin >> weight;
    sort(packs.begin(), packs.end());

    int left = 0, right = n - 1;
    int trips = 0;
    while (left <= right) {
        if (left < right && packs[left] + packs[right] <= limit) {
            ++left;
        }
        --right;
        ++trips;
    }
    cout << trips << '\n';
    return 0;
}`,
    },
  ],
  27: [
    {
      title: "Take or skip the next card",
      note: "Each recursive call decides the fate of one card. Advancing the index in both branches prevents reusing a card. A remaining target of zero succeeds even when the hand is empty.",
      cost: "O(2ᴺ) time and O(N) space",
      code: String.raw`#include <iostream>
#include <vector>
using namespace std;

bool possible(const vector<int>& cards, int i, int left) {
    if (left == 0) return true;
    if (left < 0 || i == int(cards.size())) return false;
    return possible(cards, i + 1, left)
        || possible(cards, i + 1, left - cards[i]);
}

int main() {
    int n, target;
    cin >> n >> target;
    vector<int> cards(n);
    for (int& card : cards) cin >> card;
    cout << (possible(cards, 0, target) ? "YES" : "NO") << '\n';
    return 0;
}`,
    },
    {
      title: "Meet in the middle",
      note: "Split the deck in half. Each new card doubles a list of sums by adding a copy that includes the card. For every left sum, search the sorted right list for the missing amount. This trades extra storage for a much smaller search.",
      cost: "For H = ⌈N/2⌉, O(H × 2ᴴ) time and O(2ᴴ) space",
      code: String.raw`#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

vector<int> readSums(int count) {
    vector<int> sums = {0};
    for (int i = 0; i < count; ++i) {
        int card;
        cin >> card;
        int oldSize = sums.size();
        for (int j = 0; j < oldSize; ++j) {
            sums.push_back(sums[j] + card);
        }
    }
    return sums;
}

int main() {
    int n, target;
    cin >> n >> target;
    vector<int> left = readSums(n / 2);
    vector<int> right = readSums(n - n / 2);
    sort(right.begin(), right.end());

    for (int sum : left) {
        if (binary_search(right.begin(), right.end(), target - sum)) {
            cout << "YES\n";
            return 0;
        }
    }
    cout << "NO\n";
    return 0;
}`,
    },
  ],
  28: [
    {
      title: "Try each possible last coin",
      note: "For each amount, begin with the cost of using one more penny. If a 3 or 4 fits, compare the cost of adding that coin to the best result for the smaller amount.",
      cost: "O(X) time and space",
      code: String.raw`#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int x;
    cin >> x;
    vector<int> best(x + 1, 0);
    for (int i = 1; i <= x; ++i) {
        best[i] = best[i - 1] + 1;
        if (i >= 3) best[i] = min(best[i], best[i - 3] + 1);
        if (i >= 4) best[i] = min(best[i], best[i - 4] + 1);
    }
    cout << best[x] << '\n';
    return 0;
}`,
    },
    {
      title: "Use the four-cent limit",
      note: "Each coin covers at most four cents. Remainders 0, 1 and 3 reach the rounded-up lower bound with fours and at most one extra coin. For a remainder of 2, replace one four and the two cents left over with two threes. Only 2 itself needs two pennies.",
      cost: "O(1) time and space",
      code: String.raw`#include <iostream>
using namespace std;

int main() {
    int x;
    cin >> x;
    if (x == 2) {
        cout << 2 << '\n';
    } else {
        cout << (x + 3) / 4 << '\n';
    }
    return 0;
}`,
    },
  ],
  29: [
    {
      title: "Compare working with resting",
      note: "If you rest today, keep yesterday’s best total. If you work, add today’s pay to the best total through two days ago. Calculate both options before updating the saved totals.",
      cost: "O(N) time and O(1) extra space",
      code: String.raw`#include <algorithm>
#include <iostream>
using namespace std;

int main() {
    int n;
    cin >> n;
    long long twoDaysAgo = 0, yesterday = 0;
    for (int day = 1; day <= n; ++day) {
        long long pay;
        cin >> pay;
        long long today = max(yesterday, twoDaysAgo + pay);
        twoDaysAgo = yesterday;
        yesterday = today;
    }
    cout << yesterday << '\n';
    return 0;
}`,
    },
  ],
  30: [
    {
      title: "Visit the maze in distance order",
      note: "Breadth-first search processes all cells at one distance before the next. Mark cells when they enter the queue so each is visited once. If the goal is never reached its distance stays −1.",
      cost: "O(N × M) time and space",
      code: String.raw`#include <iostream>
#include <queue>
#include <string>
#include <utility>
#include <vector>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<string> board(n);
    for (string& row : board) cin >> row;

    vector<vector<int>> distance(n, vector<int>(m, -1));
    queue<pair<int, int>> cells;
    distance[0][0] = 0;
    cells.push({0, 0});
    int dr[] = {-1, 1, 0, 0};
    int dc[] = {0, 0, -1, 1};
    while (!cells.empty()) {
        auto [r, c] = cells.front();
        cells.pop();
        for (int i = 0; i < 4; ++i) {
            int nr = r + dr[i], nc = c + dc[i];
            if (nr < 0 || nr >= n || nc < 0 || nc >= m) continue;
            if (board[nr][nc] == '#' || distance[nr][nc] != -1) continue;
            distance[nr][nc] = distance[r][c] + 1;
            cells.push({nr, nc});
        }
    }
    cout << distance[n - 1][m - 1] << '\n';
    return 0;
}`,
    },
  ],
  31: [
    {
      title: "Start with a two-hop detour",
      note: "An out-and-back pair always gives a route two hops longer than the best. Only a length one greater can improve that backup. Check both nearest giant-hop landings and, when possible, one fewer giant hop. Going farther below costs another K − 1 per landing, and farther above costs K + 1.",
      cost: "O(1) time and space",
      code: String.raw`#include <algorithm>
#include <cstdlib>
#include <iostream>
using namespace std;

int main() {
    long long a, b, k;
    int type;
    cin >> a >> b >> k >> type;

    long long distance = abs(b - a);
    long long q = distance / k, r = distance % k;
    long long shortRoute = q + r;
    long long pastRoute = q + 1 + (k - r);
    long long best = min(shortRoute, pastRoute);
    if (type == 1) {
        cout << best << '\n';
        return 0;
    }

    long long second = best + 2;
    if (shortRoute > best) second = min(second, shortRoute);
    if (pastRoute > best) second = min(second, pastRoute);
    if (q > 0) second = min(second, q - 1 + k + r);
    cout << second << '\n';
    return 0;
}`,
    },
  ],
  32: [
    {
      title: "Count active beams",
      note: "Each lamp changes the active count twice. Add one at its first spot and subtract one after its last. Turn these changes into counts in a single pass, then look up each query.",
      cost: "O(N + L + Q) time and O(N) space",
      code: String.raw`#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, lamps, queries;
    cin >> n >> lamps >> queries;
    vector<int> active(n + 2, 0);
    while (lamps--) {
        int p, s;
        cin >> p >> s;
        ++active[max(1, p - s)];
        --active[min(n, p + s) + 1];
    }
    for (int i = 1; i <= n; ++i) {
        active[i] += active[i - 1];
    }
    while (queries--) {
        int x;
        cin >> x;
        cout << (active[x] > 0 ? 'Y' : 'N') << '\n';
    }
    return 0;
}`,
    },
    {
      title: "Track the farthest illuminated spot",
      note: "For each possible start, keep the farthest end of any beam starting there. A running maximum gives the farthest spot reached by beams that have already started. A spot is lit if this maximum reaches it.",
      cost: "O(N + L + Q) time and O(N) space",
      code: String.raw`#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, lamps, queries;
    cin >> n >> lamps >> queries;
    vector<int> reach(n + 1, 0);
    while (lamps--) {
        int p, s;
        cin >> p >> s;
        int first = max(1, p - s);
        reach[first] = max(reach[first], min(n, p + s));
    }
    for (int i = 1; i <= n; ++i) {
        reach[i] = max(reach[i], reach[i - 1]);
    }
    while (queries--) {
        int x;
        cin >> x;
        cout << (reach[x] >= x ? 'Y' : 'N') << '\n';
    }
    return 0;
}`,
    },
  ],
  33: [
    {
      title: "Give each card three choices",
      note: "Assign the next card to Alice, to Bob or to neither. At the end both totals must be positive and share a divisor greater than one. With at most ten cards there are at most 59,049 complete assignments.",
      cost: "O(3ᴺ) assignments and O(N) space",
      code: String.raw`#include <iostream>
#include <numeric>
#include <vector>
using namespace std;

bool win(const vector<int>& cards, int i, int a, int b) {
    if (i == int(cards.size())) {
        return a > 0 && b > 0 && gcd(a, b) > 1;
    }
    int card = cards[i];
    return win(cards, i + 1, a + card, b)
        || win(cards, i + 1, a, b + card)
        || win(cards, i + 1, a, b);
}

int main() {
    int n;
    cin >> n;
    vector<int> cards(n);
    for (int& card : cards) cin >> card;
    cout << (win(cards, 0, 0, 0) ? "YES" : "NO") << '\n';
    return 0;
}`,
    },
    {
      title: "Make two even totals",
      note: "Four cards always suffice. With two even cards, take one each. With one even card, pair two odds for the other hand. With no evens, give each player two odds. For smaller decks check every possible split directly.",
      cost: "O(1) time and space",
      code: String.raw`#include <iostream>
#include <numeric>
using namespace std;

int main() {
    int n;
    cin >> n;
    int a, b;
    cin >> a >> b;
    bool possible = gcd(a, b) > 1;
    if (n == 3) {
        int c;
        cin >> c;
        possible = possible || gcd(a, c) > 1 || gcd(b, c) > 1
                 || gcd(a, b + c) > 1 || gcd(b, a + c) > 1
                 || gcd(c, a + b) > 1;
    } else if (n >= 4) {
        possible = true;
    }
    cout << (possible ? "YES" : "NO") << '\n';
    return 0;
}`,
    },
  ],
  34: [
    {
      title: "Count carts that must wait",
      note: "When a cart finishes, all smaller carts to its right have to wait on the side track. The largest such count is enough if you always finish the rightmost largest remaining cart, then restore the waiting carts.",
      cost: "O(N²) time and O(N) space",
      code: String.raw`#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, k;
    cin >> n >> k;
    vector<int> gems(n);
    for (int& value : gems) cin >> value;

    int capacity = 0;
    for (int i = 0; i < n; ++i) {
        int waiting = 0;
        for (int j = i + 1; j < n; ++j) {
            if (gems[j] < gems[i]) ++waiting;
        }
        capacity = max(capacity, waiting);
    }
    cout << capacity << '\n';
    return 0;
}`,
    },
    {
      title: "Measure how far carts shift right",
      note: "Sort by gem count, keeping equal carts in their original order. A cart’s rightward shift equals the number of smaller carts to its right minus the number of larger carts to its left. A cart with the most smaller carts to its right cannot have a larger cart to its left, since that cart would have an even higher count. So the largest rightward shift gives exactly the required capacity.",
      cost: "O(N log N) time and O(N) space",
      code: String.raw`#include <algorithm>
#include <iostream>
#include <utility>
#include <vector>
using namespace std;

int main() {
    int n, k;
    cin >> n >> k;
    vector<pair<int, int>> carts;
    for (int i = 0; i < n; ++i) {
        int gems;
        cin >> gems;
        carts.push_back({gems, i});
    }
    sort(carts.begin(), carts.end());

    int capacity = 0;
    for (int i = 0; i < n; ++i) {
        int original = carts[i].second;
        capacity = max(capacity, i - original);
    }
    cout << capacity << '\n';
    return 0;
}`,
    },
  ],
  35: [
    {
      title: "Connect the required cell to the border",
      note: "The budget covers the whole grid. Fence the border and connect the required cell to its closest edge. Each layer between that cell and the edge loses at least one possible interior cell. A shortest connection loses exactly that many.",
      cost: "O(T) time and O(1) space",
      code: String.raw`#include <algorithm>
#include <iostream>
using namespace std;

int main() {
    int tests;
    cin >> tests;
    while (tests--) {
        long long n, m, k, r, c;
        cin >> n >> m >> k >> r >> c;
        long long inside = max(0LL, n - 2) * max(0LL, m - 2);
        long long distance = min({r - 1, n - r, c - 1, m - c});
        cout << inside - distance << '\n';
    }
    return 0;
}`,
    },
  ],
  36: [
    {
      title: "Round up the passenger count",
      note: "Count runners and volunteers together. Adding one less than the capacity before integer division rounds a partial van up while leaving exact multiples unchanged.",
      cost: "O(1) time and space",
      code: String.raw`#include <iostream>
using namespace std;

int main() {
    long long runners, volunteers, seats;
    cin >> runners >> volunteers >> seats;

    long long passengers = runners + volunteers;
    cout << (passengers + seats - 1) / seats << '\n';
    return 0;
}`,
    },
  ],
  37: [
    {
      title: "Count the starts of standing groups",
      note: "A standing spectator starts a new group when the current length is zero. A seated spectator resets the length. Updating the maximum immediately also handles a group at the very end.",
      cost: "O(N) time and O(1) extra space",
      code: String.raw`#include <algorithm>
#include <iostream>
using namespace std;

int main() {
    char spectator;
    int groups = 0, current = 0, longest = 0;
    while (cin >> spectator) {
        if (spectator == 'S') {
            if (current == 0) ++groups;
            ++current;
            longest = max(longest, current);
        } else {
            current = 0;
        }
    }
    cout << groups << ' ' << longest << '\n';
    return 0;
}`,
    },
  ],
  38: [
    {
      title: "Pair the fastest with the slowest",
      note: "Suppose the fastest and slowest have other partners. Pairing them together and pairing their old partners cannot make either new pair slower than the old pair containing the slowest runner. Repeat on the remaining runners.",
      cost: "O(N log N) time and O(N) space",
      code: String.raw`#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> times(n);
    for (int& time : times) cin >> time;
    sort(times.begin(), times.end());

    int slowest = 0;
    for (int i = 0; i < n / 2; ++i) {
        int pairTime = times[i] + times[n - 1 - i];
        slowest = max(slowest, pairTime);
    }
    cout << slowest << '\n';
    return 0;
}`,
    },
  ],
  39: [
    {
      title: "Scan arrivals and departures",
      note: "Add each visitor on arrival and remove them one minute after their final minute. Save a new answer only for a strictly larger crowd. Starting at minute 1 with count zero also handles an empty event.",
      cost: "O(N + M) time and O(N) space",
      code: String.raw`#include <iostream>
#include <vector>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, visitors;
    cin >> n >> visitors;
    vector<int> change(n + 2, 0);
    while (visitors--) {
        int first, last;
        cin >> first >> last;
        ++change[first];
        --change[last + 1];
    }

    int crowd = 0, peak = 0, earliest = 1;
    for (int minute = 1; minute <= n; ++minute) {
        crowd += change[minute];
        if (crowd > peak) {
            peak = crowd;
            earliest = minute;
        }
    }
    cout << earliest << ' ' << peak << '\n';
    return 0;
}`,
    },
  ],
  40: [
    {
      title: "Keep the costs of the last two landings",
      note: "Every legal move comes from one of the two previous planks. Add the current landing cost to the cheaper reachable predecessor. A broken plank or two unreachable predecessors leave the current plank unreachable. Use a sentinel larger than any possible total.",
      cost: "O(N) time and O(1) extra space",
      code: String.raw`#include <algorithm>
#include <iostream>
using namespace std;

int main() {
    int n, start;
    cin >> n >> start;
    const long long unreachable = 1000000000000000LL;
    long long twoBack = unreachable;
    long long oneBack = 0;

    for (int plank = 2; plank <= n; ++plank) {
        int energy;
        cin >> energy;
        long long best = min(oneBack, twoBack);
        long long current = unreachable;
        if (energy != -1 && best != unreachable) {
            current = best + energy;
        }
        twoBack = oneBack;
        oneBack = current;
    }
    if (oneBack == unreachable) cout << -1 << '\n';
    else cout << oneBack << '\n';
    return 0;
}`,
    },
  ],
};
