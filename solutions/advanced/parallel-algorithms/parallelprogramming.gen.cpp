// Test generator for Codeforces 291D Parallel Programming: 1 <= n <= 1e4, 1 <= k <= 20, and the input
// guarantees that a program exists, which holds exactly when n - 1 <= 2^k (values at most double per step).
// Prints "n k". Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n <= 12, k random among the valid values <= 6 (both the tight k and spare steps)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1e4; k by seed: 14 (the smallest valid k), 20 (6 spare steps), or random 14..20
// Edge cases:
//   1. n = 1, k = 1 (the official sample 1: the only cell already holds 0)
//   2. n = 3, k = 2 (the official sample 2)
//   3. n = 2, k = 1 (one step, a_1 = 1 already: the step must add 0)
//   4. n = 3, k = 1 (tight: n - 1 = 2^1)
//   5. n = 5, k = 2 (tight: n - 1 = 4)
//   6. n = 9, k = 3 (tight: n - 1 = 8)
//   7. n = 8, k = 3 (n - 1 = 7, one below the power)
//   8. n = 1, k = 20 (twenty steps that must all add 0)
//   9. n = 10000, k = 14 (the smallest k at the limit: 2^13 < 9999 <= 2^14)
//  10. n = 10000, k = 20
//  11. n = 4097, k = 12 (tight: n - 1 = 4096)
//  12. n = 4098, k = 13 (n - 1 = 4097, just above a power)
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
int min_k(int n) {  // smallest k >= 1 with n - 1 <= 2^k
    int k = 1;
    while ((1LL << k) < n - 1) ++k;
    return k;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed((unsigned long long)seed);
    int n, k;
    if (mode == "edge") {
        const int E[][2] = {{1, 1}, {3, 2}, {2, 1}, {3, 1}, {5, 2}, {9, 3}, {8, 3}, {1, 20}, {10000, 14}, {10000, 20}, {4097, 12}, {4098, 13}};
        const int cnt = sizeof(E) / sizeof(E[0]);
        if (seed < 1 || seed > cnt) return 3;
        n = E[seed - 1][0], k = E[seed - 1][1];
    } else if (mode == "max") {
        n = 10000;
        k = seed % 3 == 0 ? 14 : seed % 3 == 1 ? 20 : (int)rnd(14, 20);
    } else {
        n = (int)rnd(1, 12);
        int lo = min_k(n);
        k = (int)rnd(lo, lo + 2 < 6 ? lo + 2 : 6);
        if (k < lo) k = lo;
    }
    printf("%d %d\n", n, k);
    return 0;
}
