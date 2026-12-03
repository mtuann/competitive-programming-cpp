// Test generator for CSES 1692 De Bruijn Sequence (1 <= n <= 15). The whole input is the integer n.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n = 1 .. 8 at random (the brute force's backtracking is instant there)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 15, 14 or 13 by seed % 3 (2^15 + 14 = 32782 output bits at the limit)
// Edge cases:
//   1. n = 1: one state with two loops; the answer is 01 or 10 (a code without the special case shifts into bit -1
//      or indexes state 1 of a 1-state array)
//   2. n = 2: the CSES sample (00110 or any other valid string)
//   3. n = 3: the worked example of the topic page (two loops at 00 and 11)
//   4. n = 4: 8 states; the walk from 000 closes loops early more than once, so several detours are spliced in
//   5. n = 8: the largest input the brute force sees in the edge list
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
        const int cases[] = {1, 2, 3, 4, 8};
        if (seed < 1 || seed > 5) return 3;
        cout << cases[seed - 1] << '\n';
    } else if (mode == "max") {
        cout << 15 - seed % 3 << '\n';
    } else {
        cout << rnd(1, 8) << '\n';
    }
    return 0;
}
