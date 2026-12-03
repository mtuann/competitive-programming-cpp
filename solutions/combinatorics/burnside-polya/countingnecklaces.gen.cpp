// Test generator for CSES Counting Necklaces (one line "n m", 1 <= n, m <= 1e6).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n <= 8, m <= 5 (every colouring can be enumerated by the brute force)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    shape by seed % 4: 0 n = m = 1e6 (n has many divisors), 1 n = 999983 (prime) with m = 1e6,
//          2 n = 720720 (highly composite) with random m, 3 n = 1e6 with m = 1
// Edge cases (n <= 3000, so the brute force can walk every rotation):
//   1. the sample 4 3 -> 24
//   2. n = 1, m = 1 -> 1
//   3. n = 1, m = 1e6 -> 1e6 (one pearl: every colour is its own necklace)
//   4. n = 3000, m = 1 -> 1 (one colour)
//   5. n = 6, m = 2 -> 14 (the page's worked example)
//   6. n = 7, m = 2 -> 20 (prime n: (2^7 - 2) / 7 + 2)
//   7. n = 2, m = 1e6 -> m(m + 1)/2 mod p (pairs: the division by n needs the inverse)
//   8. n = 2520, m = 1e6 (many divisors, large powers)
//   9. n = 2999 (prime), m = 999999 (large powers, sum wraps the modulus many times)
//  10. n = 12, m = 3 -> 44368 (enumerated: 531441 colourings)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

bool edge(int k) {
    const long long E[][2] = {{4, 3}, {1, 1}, {1, 1000000}, {3000, 1}, {6, 2}, {7, 2}, {2, 1000000}, {2520, 1000000}, {2999, 999999}, {12, 3}};
    if (k < 1 || k > 10) return false;
    cout << E[k - 1][0] << ' ' << E[k - 1][1] << '\n';
    return true;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        switch (seed % 4) {
            case 0: cout << 1000000 << ' ' << 1000000 << '\n'; break;
            case 1: cout << 999983 << ' ' << 1000000 << '\n'; break;
            case 2: cout << 720720 << ' ' << rnd(1, 1000000) << '\n'; break;
            default: cout << 1000000 << ' ' << 1 << '\n'; break;
        }
        return 0;
    }
    long long n = rnd(1, 8), m = rnd(1, 5);
    cout << n << ' ' << m << '\n';
    return 0;
}
