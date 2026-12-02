// Test generator for CSES 3221 Sliding Window Minimum (1 <= k <= n <= 1e7; x_1 = x,
// x_i = (a * x_{i-1} + b) mod c; 0 <= x, a, b <= 1e9, 1 <= c <= 1e9). Prints "n k", then "x a b c".
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n <= 12, c <= 10 (many equal values in a window), random k
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1e7; shape by seed % 3: 0 random a, b, c near 1e9, 1 k = 1, 2 k = n
// Edge cases:
//   1. n = k = 1
//   2. k = 1: every value is its own window minimum
//   3. k = n: one window
//   4. a = 0, b = 0: the array is x, 0, 0, ... (equal values in every window)
//   5. c = 1: every value after the first is 0
//   6. x, a, b, c near 1e9: a * x overflows 32 bits
//   7. a = 1, b = 1: increasing values (the front expires every step)
//   8. the sample: 8 5 / 3 7 1 11 (answer 3)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(long long n, long long k, long long x, long long a, long long b, long long c) {
    cout << n << ' ' << k << '\n' << x << ' ' << a << ' ' << b << ' ' << c << '\n';
}

bool edge(int e) {
    const long long B = 1000000000;
    switch (e) {
        case 1: print(1, 1, 5, 3, 1, 7); return true;
        case 2: print(9, 1, 4, 5, 2, 13); return true;
        case 3: print(9, 9, 4, 5, 2, 13); return true;
        case 4: print(7, 3, 6, 0, 0, 10); return true;
        case 5: print(6, 2, 9, 4, 3, 1); return true;
        case 6: print(10, 4, B, B, B, B - 7); return true;
        case 7: print(10, 3, 0, 1, 1, 100); return true;
        case 8: print(8, 5, 3, 7, 1, 11); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        const long long N = 10000000, B = 1000000000;
        int shape = seed % 3;
        long long k = shape == 1 ? 1 : shape == 2 ? N : rnd(1, N);
        print(N, k, rnd(0, B), rnd(0, B), rnd(0, B), rnd(B / 2, B));
    } else {
        long long n = rnd(1, 12), k = rnd(1, n), c = rnd(1, 10);
        print(n, k, rnd(0, 12), rnd(0, 9), rnd(0, 9), c);
    }
    return 0;
}
