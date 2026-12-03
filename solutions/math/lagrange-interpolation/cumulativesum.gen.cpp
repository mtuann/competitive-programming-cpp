// Test generator for AtCoder ABC 208 F Cumulative Sum (0 <= N <= 1e18, 0 <= M <= 30, 1 <= K <= 2.5e6).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "N M K".
//   small  N = 0..40, M = 0..5, K = 1..6; one seed in three has N <= K + M (a stored point)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    shape by seed % 4: 0 N = 1e18, M = 30, K = 2.5e6; 1 N = 5 * MOD + 7 (congruent to a stored
//          point), M = 30, K = 2.5e6; 2 N random below MOD, M = 30, K = 2.5e6; 3 N = 1e18, M = 0, K = 2.5e6
// Edge cases (N small enough for the table brute force):
//   1. N = 0, M = 0, K = 1 (answer 0)       2. N = 1, M = 0, K = 2.5e6 (1^K = 1)
//   3. N = 0, M = 30, K = 5 (answer 0)      4. N = 5, M = 2, K = 3 (N = d = K + M, stored)
//   5. N = 6, M = 2, K = 3 (first interpolated point)   6. N = 300, M = 30, K = 2.5e6 (largest d)
//   7. N = 200, M = 0, K = 7 (no prefix pass)            8. N = 40, M = 30, K = 1
#include <cstdlib>
#include <iostream>
#include <random>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    const long long MOD = 1'000'000'007;
    long long N, M, K;
    if (mode == "edge") {
        const long long E[][3] = {{0, 0, 1}, {1, 0, 2500000}, {0, 30, 5}, {5, 2, 3}, {6, 2, 3}, {300, 30, 2500000}, {200, 0, 7}, {40, 30, 1}};
        if (seed < 1 || seed > 8) return 3;
        N = E[seed - 1][0], M = E[seed - 1][1], K = E[seed - 1][2];
    } else if (mode == "max") {
        M = 30, K = 2500000;
        switch (seed % 4) {
            case 0: N = 1000000000000000000LL; break;
            case 1: N = 5 * MOD + 7; break;
            case 2: N = rnd(0, MOD - 1); break;
            default: N = 1000000000000000000LL, M = 0; break;
        }
    } else {
        M = rnd(0, 5), K = rnd(1, 6);
        N = seed % 3 == 0 ? rnd(0, K + M) : rnd(0, 40);
    }
    cout << N << ' ' << M << ' ' << K << '\n';
}
