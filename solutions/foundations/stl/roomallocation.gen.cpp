// Test generator for CSES 1164 Room Allocation (n <= 2e5, 1 <= a <= b <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, then n lines "a b".
//   small  n <= 8; the day range is 4, 10 or 1e9; short ranges force touching stays (one leaves on
//          the day another arrives: they may NOT share a room) and one-day stays a = b
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 2e5; shape by seed % 3: 0 random, 1 every stay [1, 1e9] (2e5 rooms),
//          2 disjoint one-day stays in reverse order (1 room)
// Edge cases:
//   1. n = 1 (1 room)
//   2. touching stays [1, 2] and [2, 3]: the same day, two rooms
//   3. [1, 2] and [3, 4]: the next day, one room
//   4. five identical stays (5 rooms)
//   5. one-day stays a = b on the same day and on the next day
//   6. days at 1e9
//   7. one long stay and short stays nested inside it (2 rooms)
//   8. stays given in reverse order of arrival
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <utility>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

using Stay = pair<long long, long long>;
void print(const vector<Stay> &s) {
    cout << s.size() << '\n';
    for (auto [a, b] : s) cout << a << ' ' << b << '\n';
}

bool edge(int c) {
    const long long B = 1000000000;
    vector<Stay> s;
    switch (c) {
        case 1: s = {{1, 1}}; break;
        case 2: s = {{1, 2}, {2, 3}}; break;
        case 3: s = {{1, 2}, {3, 4}}; break;
        case 4: s.assign(5, {2, 6}); break;
        case 5: s = {{1, 1}, {1, 1}, {2, 2}, {3, 3}}; break;
        case 6: s = {{B, B}, {1, B}, {B - 1, B - 1}}; break;
        case 7: s = {{1, 10}, {2, 3}, {4, 5}, {6, 7}}; break;
        case 8: s = {{7, 8}, {5, 6}, {3, 4}, {1, 2}, {1, 8}}; break;
        default: return false;
    }
    print(s);
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<Stay> s;
    if (mode == "max") {
        const int N = 200000;
        const long long B = 1000000000;
        int shape = seed % 3;
        for (int i = 0; i < N; ++i) {
            if (shape == 1) s.push_back({1, B});
            else if (shape == 2) s.push_back({N - i, N - i});
            else {
                long long a = rnd(1, B);
                s.push_back({a, rnd(a, B)});
            }
        }
    } else {
        int n = rnd(1, 8);
        const long long his[] = {4, 10, 1000000000};
        long long hi = his[rnd(0, 2)];
        const long long len[] = {0, 1, 3, hi};
        for (int i = 0; i < n; ++i) {
            long long a = rnd(1, hi);
            s.push_back({a, rnd(a, min(hi, a + len[rnd(0, 3)]))});
        }
    }
    print(s);
    return 0;
}
