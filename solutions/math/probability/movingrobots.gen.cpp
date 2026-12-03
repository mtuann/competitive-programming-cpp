// Test generator for CSES 1726 Moving Robots (1 <= k <= 100). Prints k.
// Usage: ./gen <seed> [small|edge|max]   (default small)
//   small  k in 1..6 (the brute force enumerates up to 4^k walks per robot)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    k = 100 - seed % 3 (k = 100, 99, 98: both parities of the board colouring)
// Edge cases:
//   1. k = 1: every robot changes colour on the chessboard colouring
//   2. k = 2: robots may return to their start
//   3. k = 3
//   4. k = 6: the largest k the brute force enumerates quickly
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
        const int cases[] = {1, 2, 3, 6};
        if (seed < 1 || seed > 4) return 3;
        cout << cases[seed - 1] << '\n';
        return 0;
    }
    if (mode == "max") {
        cout << 100 - seed % 3 << '\n';
        return 0;
    }
    cout << rnd(1, 6) << '\n';
    return 0;
}
