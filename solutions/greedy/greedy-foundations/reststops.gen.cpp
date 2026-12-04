// Test generator for USACO 2018 Feb Silver "Rest Stops" (1 <= L, r_F, r_B, c_i <= 1e6, 1 <= N <= 1e5,
// r_F > r_B, 0 < x_1 < ... < x_N < L).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "L N rF rB", then N lines "x c".
//   small  L <= 9, r_F - r_B <= 3, c in [1, 4] (many ties), stops at random distinct positions
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    L = 1e6, N = 1e5, r_F = 1e6, r_B = 1; tastiness by seed % 4: 0 random, 1 increasing
//          (only the last stop is used), 2 decreasing (every stop is used), 3 all 1e6
// Edge cases:
//   1. one stop: rest there until Farmer John catches up (40)
//   2. the sample (15): the tastiest stop, then a less tasty one after it
//   3. forward trap: 3 1 / 7 2 (14): resting at the first stop wastes time the tastier one needs
//   4. tastiness increasing: only the last stop is used (28)
//   5. tastiness decreasing: every stop is used (16)
//   6. all tastiness equal: one long rest at the last stop (36)
//   7. equal maxima: 2 5 / 4 5 / 6 1 (22): a tie between the two tastiest stops
//   8. stops at x = 1 and x = L - 1 (18)
//   9. r_F = r_B + 1, one second gained per meter (11)
//  10. overflow: L = 1e6, r_F = 1e6, r_B = 1, a stop at 999999 with c = 1e6 (999998000001000000, about 1e18)
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(long long L, long long rF, long long rB, const vector<pair<long long, long long>> &s) {
    cout << L << ' ' << s.size() << ' ' << rF << ' ' << rB << '\n';
    for (auto [x, c] : s) cout << x << ' ' << c << '\n';
}

bool edge(int k) {
    switch (k) {
        case 1: print(10, 3, 1, {{4, 5}}); return true;
        case 2: print(10, 4, 3, {{7, 2}, {8, 1}}); return true;
        case 3: print(10, 2, 1, {{3, 1}, {7, 2}}); return true;
        case 4: print(9, 3, 2, {{1, 1}, {3, 2}, {5, 3}, {7, 4}}); return true;
        case 5: print(9, 3, 2, {{1, 4}, {3, 3}, {5, 2}, {7, 1}}); return true;
        case 6: print(8, 5, 3, {{2, 3}, {4, 3}, {6, 3}}); return true;
        case 7: print(8, 2, 1, {{2, 5}, {4, 5}, {6, 1}}); return true;
        case 8: print(9, 3, 1, {{1, 2}, {8, 1}}); return true;
        case 9: print(6, 2, 1, {{1, 1}, {2, 3}, {4, 2}, {5, 1}}); return true;
        case 10: print(1000000, 1000000, 1, {{999999, 1000000}}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        const long long L = 1000000, n = 100000;
        vector<long long> pos;  // n distinct positions in [1, L - 1]: every 10th meter, jittered
        for (long long i = 0; i < n; ++i) pos.push_back(i * 10 + rnd(1, 9));
        vector<pair<long long, long long>> s;
        for (long long i = 0; i < n; ++i) {
            long long c;
            switch (seed % 4) {
                case 0: c = rnd(1, 1000000); break;
                case 1: c = i + 1; break;
                case 2: c = 1000000 - i; break;
                default: c = 1000000;
            }
            s.push_back({pos[i], c});
        }
        print(L, 1000000, 1, s);
        return 0;
    }
    long long L = rnd(2, 9), rB = rnd(1, 3), rF = rB + rnd(1, 3);
    long long n = rnd(1, min(5LL, L - 1));
    vector<long long> all;
    for (long long p = 1; p < L; ++p) all.push_back(p);
    shuffle(all.begin(), all.end(), rng);
    all.resize(n);
    sort(all.begin(), all.end());
    vector<pair<long long, long long>> s;
    for (long long p : all) s.push_back({p, rnd(1, 4)});
    print(L, rF, rB, s);
    return 0;
}
