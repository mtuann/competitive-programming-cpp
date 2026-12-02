// Test generator for CSES 1068 Weird Algorithm (1 <= n <= 1e6).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n.
//   small  usually n <= 30 (a short, readable sequence), sometimes any n up to 1e6
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    shape by seed % 3: 0 n = 837799 (longest sequence below 1e6), 1 n = 704511 (largest
//          value), 2 a random n up to 1e6
// Edge cases:
//   1. n = 1: the output is just "1"
//   2. n = 2: one halving
//   3. n = 3: goes up first (3 10 5 16 8 4 2 1)
//   4. n = 27: 111 steps, peaks at 9232
//   5. n = 524288 = 2^19: only halvings
//   6. n = 704511: peaks at 56991483520, which overflows int
//   7. n = 837799: the longest sequence for n below 1e6 (525 numbers)
//   8. n = 1e6: the largest input
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") {
        const long long cases[] = {1, 2, 3, 27, 524288, 704511, 837799, 1000000};
        if (seed < 1 || seed > 8) return 3;
        cout << cases[seed - 1] << '\n';
        return 0;
    }
    long long n;
    if (mode == "max") n = seed % 3 == 0 ? 837799 : seed % 3 == 1 ? 704511 : rnd(1, 1000000);
    else n = rnd(0, 2) == 0 ? rnd(1, 1000000) : rnd(1, 30);
    cout << n << '\n';
    return 0;
}
