// Test generator for CSES Counting Grids (one line "n", 1 <= n <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n in 1..12 (odd and even)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1e9 (seed even) or 999999999 (odd): n^2 is about 1e18 and must stay a long long
// Edge cases (n <= 1000 so the brute force can walk the cell permutations):
//   1. the sample 4 -> 16456
//   2. n = 1 -> 2 (one cell, the centre of every rotation)
//   3. n = 2 -> 6
//   4. n = 3 -> 140 (odd: the centre is a cycle of its own)
//   5. n = 999 (odd, large exponents)
//   6. n = 1000 (even, large exponents)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
using namespace std;
int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    mt19937_64 rng(seed);
    if (mode == "edge") {
        const long long E[] = {4, 1, 2, 3, 999, 1000};
        if (seed < 1 || seed > 6) return 3;
        cout << E[seed - 1] << '\n';
        return 0;
    }
    if (mode == "max") { cout << (seed % 2 ? 999999999 : 1000000000) << '\n'; return 0; }
    cout << 1 + (long long)(rng() % 12) << '\n';
    return 0;
}
