// Test generator for AtCoder TDPC T - Fibonacci (2 <= K <= 1000, 1 <= N <= 10^9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "K N".
//   small  K in [2, 8], N in [1, 80]
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    K = 1000 (or random K), N near 10^9; shape by seed % 4
// Edge cases:
//   1. sample 1: 2 10 (Fibonacci, 55)
//   2. sample 2: 3 10 (105)
//   3. K = 2, N = 1 (the first term; exponent N - 1 = 0)
//   4. K = 1000, N = 1000 (the last given term, still 1)
//   5. K = 1000, N = 1001 (the first computed term: 1000)
//   6. K = 1000, N = 1002 (2000: the window starts to slide)
//   7. K = 1000, N = 3000 (values wrap modulo 1e9+7)
//   8. K = 2, N = 1000000 (long Fibonacci, many wraps)
//   9. K = 1000, N = 1000000 (largest input the O(N) brute force still checks)
//  10. K = 3, N = 1025 (exponent 1024 = 2^10: one set bit)
//  11. K = 3, N = 1024 (exponent 1023: every bit set)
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
        const long long cases[][2] = {{2, 10}, {3, 10}, {2, 1}, {1000, 1000}, {1000, 1001}, {1000, 1002},
                                      {1000, 3000}, {2, 1000000}, {1000, 1000000}, {3, 1025}, {3, 1024}};
        if (seed < 1 || seed > 11) return 3;
        cout << cases[seed - 1][0] << ' ' << cases[seed - 1][1] << '\n';
        return 0;
    }
    if (mode == "max") {
        long long K = 1000, N;
        switch (seed % 4) {
            case 0: N = 1000000000; break;                                        // the limit
            case 1: N = 536870912 + 1; break;                                     // N - 1 = 2^29: one set bit
            case 2: N = 536870911 + 1; break;                                     // N - 1 = 2^29 - 1: all bits set
            default: K = 2 + static_cast<long long>(rng() % 999); N = 900000000 + static_cast<long long>(rng() % 100000001); break;
        }
        cout << K << ' ' << N << '\n';
        return 0;
    }
    long long K = 2 + static_cast<long long>(rng() % 7);
    long long N = 1 + static_cast<long long>(rng() % 80);
    cout << K << ' ' << N << '\n';
    return 0;
}
