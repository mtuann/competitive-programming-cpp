// Test generator for CSES 2163 Josephus Problem II (1 <= n <= 2e5, 0 <= k <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n = 1..12, k = 0..15 (k often >= n, so the modulo matters)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 2e5; k by seed % 3: 0 random up to 1e9, 1 k = 1e9, 2 k = n - 1
// Edge cases:
//   1. n = 1, k = 0
//   2. n = 1, k = 1e9
//   3. k = 0: children leave in order 1..n
//   4. the CSES sample 7 2
//   5. k = n - 1 (the child just before the start)
//   6. k = 1e9 with a small n (only k mod size matters; pos + k must not overflow int)
//   7. k = n (k a multiple of the size)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

bool edge(int k) {
    switch (k) {
        case 1: cout << "1 0\n"; return true;
        case 2: cout << "1 1000000000\n"; return true;
        case 3: cout << "6 0\n"; return true;
        case 4: cout << "7 2\n"; return true;
        case 5: cout << "5 4\n"; return true;
        case 6: cout << "9 1000000000\n"; return true;
        case 7: cout << "5 5\n"; return true;
        default: return false;
    }
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        const int n = 200000;
        int shape = (int)(seed % 3);
        long long k = shape == 0 ? rnd(0, 1000000000) : shape == 1 ? 1000000000 : n - 1;
        cout << n << ' ' << k << '\n';
        return 0;
    }
    cout << rnd(1, 12) << ' ' << rnd(0, 15) << '\n';
    return 0;
}
