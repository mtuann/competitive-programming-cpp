// Test generator for CSES 1665 Coding Company (1 <= n <= 100, 0 <= x <= 5000, 0 <= t_i <= 100).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n x" and the n skills.
//   small  n <= 8, skills 0..10, x 0..30 (readable; the brute force tries every division)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 100; shape by seed % 4: 0 random skills 0..100 with x = 5000 (the full table; note that with n = 100
//          and skills <= 100 no division costs more than 50 * 100 = 5000, so the answer is Bell(100) mod 1e9+7 =
//          193120002), 1 random skills with x random in 500..4999 (the cut at x matters), 2 skills 0, 1, ..., 99
//          with x = 1000 (many small gaps), 3 half the coders at 0 and half at 100 with x = 4999 (just below the
//          most expensive divisions)
// Edge cases:
//   1. n = 1 (one team of one coder)
//   2. x = 0 with distinct skills (only all-singletons and teams of equal skills count)
//   3. all skills equal, n = 6 (penalty always 0: Bell(6) = 203)
//   4. x large enough for every division (n = 7: Bell(7) = 877)
//   5. skills 0 and 100 (the extreme values), x = 99 and the boundary x = 100 in case 6
//   6. the same with x = 100 (penalty exactly x is allowed)
//   7. the sample: 3 2 / 2 5 3
//   8. n = 10 unsorted skills with repeats, x = 12 (the largest brute-force case)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(int x, const vector<int> &t) {
    cout << t.size() << ' ' << x << '\n';
    for (size_t i = 0; i < t.size(); ++i) cout << t[i] << (i + 1 < t.size() ? ' ' : '\n');
}

bool edge(int c) {
    switch (c) {
        case 1: print(0, {42}); return true;
        case 2: print(0, {1, 3, 3, 7, 1}); return true;
        case 3: print(0, {5, 5, 5, 5, 5, 5}); return true;
        case 4: print(5000, {9, 0, 4, 100, 7, 7, 63}); return true;
        case 5: print(99, {0, 100, 0, 100, 50}); return true;
        case 6: print(100, {0, 100, 0, 100, 50}); return true;
        case 7: print(2, {2, 5, 3}); return true;
        case 8: print(12, {4, 1, 9, 4, 6, 1, 8, 3, 4, 7}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    unsigned long long seed = argc > 1 ? strtoull(argv[1], nullptr, 10) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        const int n = 100;
        vector<int> t(n);
        int x = 5000;
        for (int i = 0; i < n; ++i) {
            if (seed % 4 <= 1) t[i] = (int)rnd(0, 100);
            else if (seed % 4 == 2) t[i] = i;
            else t[i] = i % 2 ? 100 : 0;
        }
        if (seed % 4 == 1) x = (int)rnd(500, 4999);
        if (seed % 4 == 2) x = 1000;
        if (seed % 4 == 3) x = 4999;
        print(x, t);
        return 0;
    }
    int n = (int)rnd(1, 8);
    vector<int> t(n);
    for (int &v : t) v = (int)rnd(0, 10);
    print((int)rnd(0, 30), t);
    return 0;
}
