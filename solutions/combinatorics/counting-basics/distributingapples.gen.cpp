// Test generator for CSES Distributing Apples (1 <= n, m <= 1e6).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n m".
//   small  n, m <= 12 (answers small enough to check by hand)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    shape by seed % 3: 0 n = m = 1e6 (table index 2e6 - 1), 1 random n, m in [5e5, 1e6],
//          2 n = 1e6, m = 1 or n = 1, m = 1e6 (one side tiny, the table is still 1e6 long)
// Edge cases (each with n * m <= 2e6 for the O(n m) brute force):
//   1. the sample 3 2 -> 6
//   2. n = 1, m = 1 -> 1 (one child takes everything)
//   3. n = 1, m = 1e6 -> 1
//   4. n = 1e6, m = 1 -> 1e6 (choose the child of the only apple)
//   5. n = 2, m = 1e6 -> 1e6 + 1
//   6. n = 1e6, m = 2 -> C(1e6 + 1, 2) mod p (the table index n + m - 1 = 1e6 + 1)
//   7. n = 1000, m = 1000 -> C(1999, 999) mod p (reduced many times)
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
        const long long E[][2] = {{3, 2}, {1, 1}, {1, 1000000}, {1000000, 1}, {2, 1000000}, {1000000, 2}, {1000, 1000}};
        if (seed < 1 || seed > 7) return 3;
        cout << E[seed - 1][0] << ' ' << E[seed - 1][1] << '\n';
        return 0;
    }
    if (mode == "max") {
        int shape = seed % 3;
        if (shape == 0) cout << 1000000 << ' ' << 1000000 << '\n';
        else if (shape == 1) cout << rnd(500000, 1000000) << ' ' << rnd(500000, 1000000) << '\n';
        else if (seed % 2) cout << 1000000 << ' ' << 1 << '\n';
        else cout << 1 << ' ' << 1000000 << '\n';
        return 0;
    }
    cout << rnd(1, 12) << ' ' << rnd(1, 12) << '\n';
    return 0;
}
