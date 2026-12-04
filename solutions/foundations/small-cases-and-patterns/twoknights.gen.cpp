// Test generator for CSES 1072 Two Knights (1 <= n <= 10000). Prints n.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n in 1..12 in four tests out of five, otherwise n in 13..60
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 10000 for even seeds, n in 9000..9999 for odd seeds (only time and output size;
//          the brute force is not run on max tests)
// Edge cases:
//   1. n = 1: one line, 0 (a loop that starts at k = 0 prints an extra line)
//   2. n = 2: no knight move fits on a 2 x 2 board, every pair is safe (6)
//   3. n = 3: the first board with attacking pairs (8 of them)
//   4. n = 4: a formula fitted to k = 1..3 only, and a brute force that tests |dr| + |dc| = 3, both
//      go wrong here first
//   5. n = 8: the CSES sample
//   6. n = 215: the last k for which k^2 (k^2 - 1) still fits in int
//   7. n = 216: the first k for which k^2 (k^2 - 1) overflows int
//   8. n = 300
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>

using namespace std;

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    mt19937_64 rng(seed);
    auto rnd = [&](long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); };
    if (mode == "edge") {
        const int cases[] = {1, 2, 3, 4, 8, 215, 216, 300};
        if (seed < 1 || seed > 8) return 3;
        cout << cases[seed - 1] << '\n';
        return 0;
    }
    if (mode == "max") {
        cout << (seed % 2 == 0 ? 10000 : rnd(9000, 9999)) << '\n';
        return 0;
    }
    cout << (rnd(0, 4) ? rnd(1, 12) : rnd(13, 60)) << '\n';
    return 0;
}
