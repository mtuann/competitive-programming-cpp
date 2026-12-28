// Test generator for CSES 1727 Candy Lottery (1 <= n, k <= 100). Prints "n k".
// Usage: ./gen <seed> [small|edge|max]   (default small)
//   small  k^n <= 50 000 (the brute force enumerates every way to hand out the candies)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    shape by seed % 3: 0 n = k = 100, 1 n = 100 and k random, 2 n random and k = 100
// Edge cases:
//   1. n = k = 1: one outcome, 1.000000
//   2. n = 1, k = 9: the plain mean (k + 1) / 2 = 5.000000
//   3. n = 9, k = 1: every child gets 1, 1.000000
//   4. the CSES sample n = 2, k = 3: 22/9 = 2.444444
//   5. n = 2, k = 2: 7/4 = 1.750000, an exact decimal
//   6. n = 15, k = 2: 2 - 2^-15 = 1.999969 (the tail term (1/2)^15 must not be dropped)
//   7. n = 4, k = 20: exactly 16.4833375, a tie: half to even prints 16.483338
//   8. n = 7, k = 10: exactly 9.1919575, a tie whose terms are not exact in binary: prints 9.191958
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") {
        const int cases[][2] = {{1, 1}, {1, 9}, {9, 1}, {2, 3}, {2, 2}, {15, 2}, {4, 20}, {7, 10}};
        if (seed < 1 || seed > 8) return 3;
        cout << cases[seed - 1][0] << ' ' << cases[seed - 1][1] << '\n';
        return 0;
    }
    if (mode == "max") {
        int shape = seed % 3;
        cout << (shape == 2 ? rnd(1, 100) : 100) << ' ' << (shape == 1 ? rnd(1, 100) : 100) << '\n';
        return 0;
    }
    int n = rnd(1, 6);
    auto fits = [&](long long k) {  // k^n <= 50 000
        long long p = 1;
        for (int i = 0; i < n; ++i) p *= k;
        return p <= 50000;
    };
    int hi = 1;
    while (hi < 100 && fits(hi + 1)) ++hi;
    int k = rnd(1, hi);
    cout << n << ' ' << k << '\n';
    return 0;
}
