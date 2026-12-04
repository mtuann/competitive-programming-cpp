// Test generator for AtCoder ABC217 H - Snuketoon
// (1 <= N <= 2*10^5, 1 <= T_1 < ... < T_N <= 10^9, D_i in {0, 1}, -10^9 <= X_i <= 10^9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints N, then N lines "T D X".
//   small  N <= 8, T_N <= 25, |X| <= 10
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 2*10^5; shape by seed % 3: random T and X over the full range, T_i = i with X = +-10^9
//          alternating (largest answer, every hinge cuts the minimizer interval), T_i = i with |X| <= 5
//          (minimizer interval pinned, many equal breakpoints)
// Edge cases (T_N <= 3000 so the brute force runs on all of them):
//   1. official sample 1 (answer 7)
//   2. official sample 2 (answer 0)
//   3. official sample 3: X = +-10^9 alternating, answer 4999999997 (needs 64 bits)
//   4. N = 1, T = 1, D = 0, X = 10^9 (answer 10^9 - 1)
//   5. N = 1, T = 1, D = 1, X = -10^9 (answer 10^9 - 1)
//   6. N = 1, T = 1, D = 0, X = 0 (no damage: answer 0)
//   7. N = 1, T = 1, D = 1, X = 1 (no damage: answer 0, standing still is fine)
//   8. N = 2000, T_i = i, D = 0, X = 10^9: run right forever, sum of (10^9 - i)
//   9. N = 2000, T_i = i, D alternating, X = +-10: oscillation that cannot be followed
//  10. two shots: T = 1 and T = 3000 (a large gap widens the interval a lot)
//  11. N = 2000, T_i = i, X_i = 0, D alternating (the minimizer interval collapses to one point)
//  12. N = 1500, T_i = 2i, random D, |X| <= 50
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

struct Shot { long long t; int d; long long x; };

static void print(const vector<Shot>& s) {
    cout << s.size() << '\n';
    for (const Shot& q : s) cout << q.t << ' ' << q.d << ' ' << q.x << '\n';
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    mt19937_64 rng(seed);
    auto rnd = [&](long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); };
    const long long E9 = 1000000000;
    vector<Shot> s;
    if (mode == "edge") {
        switch (seed) {
            case 1: s = {{1, 0, 3}, {3, 1, 0}, {4, 0, 6}}; break;
            case 2: s = {{1, 0, 1}, {6, 1, 1}, {8, 0, -1}}; break;
            case 3: s = {{1, 0, E9}, {2, 1, -E9}, {3, 0, E9}, {4, 1, -E9}, {5, 0, E9}}; break;
            case 4: s = {{1, 0, E9}}; break;
            case 5: s = {{1, 1, -E9}}; break;
            case 6: s = {{1, 0, 0}}; break;
            case 7: s = {{1, 1, 1}}; break;
            case 8: for (int i = 1; i <= 2000; ++i) s.push_back({i, 0, E9}); break;
            case 9: for (int i = 1; i <= 2000; ++i) s.push_back({i, i % 2, i % 2 ? -10 : 10}); break;
            case 10: s = {{1, 0, 5}, {3000, 1, -2500}}; break;
            case 11: for (int i = 1; i <= 2000; ++i) s.push_back({i, i % 2, 0}); break;
            case 12: for (int i = 1; i <= 1500; ++i) s.push_back({2LL * i, (int)rnd(0, 1), rnd(-50, 50)}); break;
            default: return 3;
        }
        print(s);
        return 0;
    }
    if (mode == "max") {
        int n = 200000;
        int shape = (int)(seed % 3);
        if (shape == 0) {
            vector<long long> t;
            // n distinct times in [1, 10^9], sorted
            long long step = E9 / n;
            for (int i = 0; i < n; ++i) t.push_back(1 + (long long)i * step + rnd(0, step - 1));
            for (int i = 0; i < n; ++i) s.push_back({t[i], (int)rnd(0, 1), rnd(-E9, E9)});
        } else if (shape == 1) {
            for (int i = 1; i <= n; ++i) s.push_back({i, i % 2, i % 2 ? -E9 : E9});
        } else {
            for (int i = 1; i <= n; ++i) s.push_back({i, (int)rnd(0, 1), rnd(-5, 5)});
        }
        print(s);
        return 0;
    }
    int n = (int)rnd(1, 8);
    long long t = 0;
    for (int i = 0; i < n; ++i) {
        t += rnd(1, 3);
        s.push_back({t, (int)rnd(0, 1), rnd(-10, 10)});
    }
    print(s);
    return 0;
}
