// Test generator for CSES Christmas Party (1 <= n <= 1e6).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n".
//   small  n in [1, 20]
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    shape by seed % 2: 0 n = 1e6, 1 random n in [5e5, 1e6]
// Edge cases (each small enough for the O(n^2) brute force):
//   1. the sample 4 -> 9
//   2. n = 1 -> 0 (nobody else to give to)
//   3. n = 2 -> 1 (one swap)
//   4. n = 3 -> 2
//   5. n = 21 -> D(21) mod p (D(21) is the first derangement number above 2^63)
//   6. n = 3000 -> many reductions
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
        const int E[] = {4, 1, 2, 3, 21, 3000};
        if (seed < 1 || seed > 6) return 3;
        cout << E[seed - 1] << '\n';
        return 0;
    }
    if (mode == "max") {
        cout << (seed % 2 == 0 ? 1000000 : rnd(500000, 1000000)) << '\n';
        return 0;
    }
    cout << rnd(1, 20) << '\n';
    return 0;
}
