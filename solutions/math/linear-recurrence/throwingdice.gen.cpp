// Test generator for CSES Throwing Dice (one integer n, 1 <= n <= 1e18).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n.
//   small  n from 1 to 60 (the brute force DP is instant)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    shape by seed % 3: 0 n = 1e18, 1 random n in [1e17, 1e18], 2 n = 2^59 + 4 (exponent 2^59 - 1: all bits set)
// Edge cases:
//   1. the CSES sample n = 8 (answer 125)
//   2. n = 1 (smallest input, a base value)
//   3. n = 5 (the last base value f(5) = 16)
//   4. n = 6 (the first value from the matrix power, exponent 1)
//   5. n = 7 (exponent 2)
//   6. n = 68 (exponent 63 = 2^6 - 1: every bit set, result multiplied at every step)
//   7. n = 69 (exponent 64 = 2^6: one set bit, only the last product)
//   8. n = 1000000 (values wrap modulo 1e9+7 many times; still fine for the O(n) brute force)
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
        const long long cases[] = {8, 1, 5, 6, 7, 68, 69, 1000000};
        if (seed < 1 || seed > 8) return 3;
        cout << cases[seed - 1] << '\n';
        return 0;
    }
    if (mode == "max") {
        int shape = seed % 3;
        long long n = shape == 0 ? 1000000000000000000LL
                    : shape == 1 ? 100000000000000000LL + (long long)(rng() % 900000000000000001ULL)
                                 : (1LL << 59) + 4;
        cout << n << '\n';
        return 0;
    }
    cout << 1 + (long long)(rng() % 60) << '\n';
    return 0;
}
