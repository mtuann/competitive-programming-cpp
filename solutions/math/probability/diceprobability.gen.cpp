// Test generator for CSES 1725 Dice Probability (1 <= n <= 100, 1 <= a <= b <= 6n). Prints "n a b".
// Usage: ./gen <seed> [small|edge|max]   (default small)
//   small  n <= 6 (the brute force enumerates 6^n sequences), a <= b random in [1, 6n]
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 100; shape by seed % 3: 0 random a <= b, 1 the whole range [1, 600] (answer 1),
//          2 the single most likely sum a = b = 350
// Edge cases:
//   1. n = 1, a = b = 1: one face, 1/6
//   2. n = 1, a = 1, b = 6: every outcome, answer 1.000000
//   3. n = 8, a = b = 8: only all-ones, 6^-8 = 0.0000006 rounds to 0.000001
//   4. n = 8, a = b = 48: only all-sixes, the top end of the table
//   5. n = 8, a = 8, b = 48: the whole range, answer 1.000000 (rounding of a sum of many terms)
//   6. n = 2, a = b = 7: the most likely sum of two dice, 1/6
//   7. n = 3, a = 3, b = 9: the lower part of a symmetric distribution, 0.375 (81/216), a finite decimal
//   8. n = 5, a = 17, b = 18: the middle sums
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
        const int E[][3] = {{1, 1, 1}, {1, 1, 6}, {8, 8, 8}, {8, 48, 48}, {8, 8, 48}, {2, 7, 7}, {3, 3, 9}, {5, 17, 18}};
        if (seed < 1 || seed > 8) return 3;
        cout << E[seed - 1][0] << ' ' << E[seed - 1][1] << ' ' << E[seed - 1][2] << '\n';
        return 0;
    }
    int n = mode == "max" ? 100 : (int)rnd(1, 6);
    int a, b;
    if (mode == "max" && seed % 3 == 1) a = 1, b = 6 * n;
    else if (mode == "max" && seed % 3 == 2) a = b = 350;
    else {
        a = (int)rnd(1, 6 * n);
        b = (int)rnd(a, 6 * n);
    }
    cout << n << ' ' << a << ' ' << b << '\n';
    return 0;
}
