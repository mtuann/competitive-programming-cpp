// Test generator for Codeforces 873D - Merge Sort.
// Limits: 1 <= n <= 10^5, 1 <= k <= 2 * 10^5.
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n k".
//   small  n in 1..8, k in 1..2n + 2 (odd and even, inside and above 2n - 1)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 10^5; by (seed - 1) % 4: k = 2n - 1 = 199999 (every segment splits); a random odd
//          k <= 2n - 1; k = 200000 (even, -1); k = 1 (sorted array)
// Edge cases:
//   1. n = 1, k = 1 (the array "1")
//   2. n = 1, k = 3 (-1: one element never splits)
//   3. the first sample: n = 3, k = 3
//   4. the second sample: n = 4, k = 1
//   5. the third sample: n = 5, k = 6 (-1: even)
//   6. n = 5, k = 9 = 2n - 1 (every segment splits)
//   7. n = 5, k = 11 > 2n - 1 (-1)
//   8. n = 7, k = 5: only the left part of the recursion splits
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

int main(int argc, char **argv) {
    int seed = argc > 1 ? atoi(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed * 1000003ULL + 67);
    int n, k;
    if (mode == "edge") {
        static const int cases[][2] = {{1, 1}, {1, 3}, {3, 3}, {4, 1}, {5, 6}, {5, 9}, {5, 11}, {7, 5}};
        if (seed < 1 || seed > 8) return 3;
        n = cases[seed - 1][0];
        k = cases[seed - 1][1];
    } else if (mode == "max") {
        n = 100000;
        int shape = (seed - 1) % 4;
        if (shape == 0) k = 2 * n - 1;
        else if (shape == 1) k = 2 * (int)rnd(0, n - 1) + 1;
        else if (shape == 2) k = 200000;
        else k = 1;
    } else {
        n = (int)rnd(1, 8);
        k = (int)rnd(1, 2 * n + 2);
    }
    printf("%d %d\n", n, k);
    return 0;
}
