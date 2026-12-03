// Test generator for CSES Bracket Sequences I (1 <= n <= 1e6).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n".
//   small  n in [1, 30] (odd and even)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    shape by seed % 3: 0 n = 1e6 (the table reaches 1e6), 1 n = 999999 (odd: 0), 2 random even n in [5e5, 1e6]
// Edge cases (each small enough for the O(n^2) brute force):
//   1. the sample 6 -> 5
//   2. n = 1 -> 0 (odd, smallest)
//   3. n = 2 -> 1 (one pair)
//   4. n = 3 -> 0 (odd)
//   5. n = 72 -> C_36 mod p (C_36 is the first Catalan number above 2^63)
//   6. n = 2000 -> C_1000 mod p (reduced many times)
//   7. n = 1999 -> 0 (large odd)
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
        const int E[] = {6, 1, 2, 3, 72, 2000, 1999};
        if (seed < 1 || seed > 7) return 3;
        cout << E[seed - 1] << '\n';
        return 0;
    }
    if (mode == "max") {
        int shape = seed % 3;
        if (shape == 0) cout << 1000000 << '\n';
        else if (shape == 1) cout << 999999 << '\n';
        else cout << 2 * rnd(250000, 500000) << '\n';
        return 0;
    }
    cout << rnd(1, 30) << '\n';
    return 0;
}
