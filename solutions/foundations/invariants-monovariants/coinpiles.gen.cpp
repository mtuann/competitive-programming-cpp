// Test generator for CSES 1754 Coin Piles (t <= 1e5, 0 <= a, b <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints t, then t lines "a b".
//   small  t <= 10, a, b <= 30 (both verdicts, the wedge boundary b = 2a often)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    t = 1e5; shape by seed % 4: 0 random a, b up to 1e9; 1 YES pairs on and next to the boundary
//          b = 2a and a = 2b with large values; 2 large equal piles a = b (YES exactly when 3 | 2a);
//          3 sums divisible by 3 but just outside the bound (b = 2a + 3), all NO
// Edge cases (the brute force must handle them, so values stay <= 2000):
//   1. 0 0 (YES: nothing to do)
//   2. the CSES sample: 2 1, 2 2, 3 3
//   3. sum divisible by 3 but unbalanced: 0 3, 3 0, 1 5, 5 1, 2 7, 7 2 (all NO)
//   4. the boundary b = 2a and a = 2b: 1 2, 2 1, 5 10, 10 5, 0 0 (all YES)
//   5. one step past the boundary with the right remainder: (a, 2a + 3) and (2a + 3, a), a = 0..6 (NO)
//   6. one pile empty: 0 1, 0 2, 1 0, 2 0 (NO)
//   7. all 81 states with a, b in 0..8 (the overview figure of the page)
//   8. large equal piles 1998 1998 (YES), 1999 1999 (NO), 2000 2000 (NO), 2000 1000 (YES), 1000 2000 (YES)
//   9. a = 10 fixed, b swept from 2 to 29 (every remainder, both sides of the bound)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <utility>
#include <vector>

using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<pair<long long, long long>> &q) {
    cout << q.size() << '\n';
    for (auto [a, b] : q) cout << a << ' ' << b << '\n';
}

bool edge(int c) {
    vector<pair<long long, long long>> q;
    switch (c) {
        case 1: q = {{0, 0}}; break;
        case 2: q = {{2, 1}, {2, 2}, {3, 3}}; break;
        case 3: q = {{0, 3}, {3, 0}, {1, 5}, {5, 1}, {2, 7}, {7, 2}}; break;
        case 4: q = {{1, 2}, {2, 1}, {5, 10}, {10, 5}, {0, 0}}; break;
        case 5:
            for (int a = 0; a <= 6; ++a) q.push_back({a, 2 * a + 3}), q.push_back({2 * a + 3, a});
            break;
        case 6: q = {{0, 1}, {0, 2}, {1, 0}, {2, 0}}; break;
        case 7:
            for (int a = 0; a <= 8; ++a)
                for (int b = 0; b <= 8; ++b) q.push_back({a, b});
            break;
        case 8: q = {{1998, 1998}, {1999, 1999}, {2000, 2000}, {2000, 1000}, {1000, 2000}}; break;
        case 9:
            for (int b = 2; b <= 29; ++b) q.push_back({10, b});
            break;
        default: return false;
    }
    print(q);
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    const long long B = 1000000000;
    vector<pair<long long, long long>> q;
    if (mode == "max") {
        const int T = 100000;
        int shape = seed % 4;
        for (int i = 0; i < T; ++i) {
            long long a, b;
            if (shape == 0) {
                a = rnd(0, B), b = rnd(0, B);
            } else if (shape == 1) {
                a = rnd(B / 4, B / 2);
                b = 2 * a - 3 * rnd(0, 2);  // b = 2a, 2a - 3, 2a - 6: same remainder, inside the bound
                if (rnd(0, 1)) swap(a, b);
            } else if (shape == 2) {
                a = b = rnd(B - 1000, B);
            } else {
                a = rnd(0, (B - 3) / 2);
                b = 2 * a + 3;  // sum 3a + 3, divisible by 3, but b > 2a
                if (rnd(0, 1)) swap(a, b);
            }
            q.push_back({a, b});
        }
    } else {
        int t = (int)rnd(1, 10);
        for (int i = 0; i < t; ++i) {
            long long a = rnd(0, 30), b;
            int kind = (int)rnd(0, 2);
            if (kind == 0) b = rnd(0, 30);
            else if (kind == 1) b = min(30LL, max(0LL, 2 * a + rnd(-4, 4)));  // near the boundary
            else b = min(30LL, a + 3 * rnd(0, 3));                             // same remainder class as 2a
            if (rnd(0, 1)) swap(a, b);
            q.push_back({a, b});
        }
    }
    print(q);
    return 0;
}
