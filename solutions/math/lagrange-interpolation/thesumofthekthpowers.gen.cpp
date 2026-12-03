// Test generator for Codeforces 622F The Sum of the k-th Powers (1 <= n <= 1e9, 0 <= k <= 1e6).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n k".
//   small  n = 1..60, k = 0..8; one seed in three has n <= k + 1 (x is a stored point)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    shape by seed % 4: 1 n = 1e9, k = 1e6; 0 n = 1e9, k = 0; 2 n = k + 2 = 1e6 + 2 (first
//          point that needs interpolation); 3 n random up to 1e9, k random up to 1e6
// Edge cases (each small enough for the O(n log k) brute force):
//   1. n = 1, k = 0            2. n = 1, k = 1e6               3. n = k + 1 = 1001 (x = d, stored)
//   4. n = k + 2 = 1002 (first interpolated point)            5. n = 2000, k = 1e6 (n far below d)
//   6. n = 20000, k = 0 (S = n, 0^0 trap)                     7. n = 20000, k = 1
//   8. n = 19999, k = 999999 (odd degree, large k)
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
    long long n, k;
    if (mode == "edge") {
        const long long E[][2] = {{1, 0}, {1, 1000000}, {1001, 1000}, {1002, 1000}, {2000, 1000000}, {20000, 0}, {20000, 1}, {19999, 999999}};
        if (seed < 1 || seed > 8) return 3;
        n = E[seed - 1][0], k = E[seed - 1][1];
    } else if (mode == "max") {
        switch (seed % 4) {
            case 1: n = 1000000000, k = 1000000; break;
            case 0: n = 1000000000, k = 0; break;
            case 2: k = 1000000, n = k + 2; break;
            default: n = rnd(1, 1000000000), k = rnd(0, 1000000); break;
        }
    } else {
        k = rnd(0, 8);
        n = seed % 3 == 0 ? rnd(1, k + 1) : rnd(1, 60);
    }
    cout << n << ' ' << k << '\n';
}
