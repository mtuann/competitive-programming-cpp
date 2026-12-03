// Test generator for Library Checker Sum of Totient Function: one integer N (1 <= N <= 10^10).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  N random in [1, 200000]
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    by seed % 5: N = 10^10; N = 10^10 - 1; N random in [9 * 10^9, 10^10]; N = 2^32 (N (N + 1) / 2
//          overflows 64 bits above about 4.29e9); N = 10 * 998244353 (N = 0 modulo the answer's modulus)
// Edge cases (all small enough for the brute force):
//   1. N = 1 (only phi(1) = 1)          2. N = 2            3. N = 3
//   4. N = 5, 5. N = 6, 6. N = 8 (the three statement samples)
//   7. N = 7: the sieve limit is K = 1, every value above 1 goes through the recursion
//   8. N = 26 (K = 4) and 9. N = 27 (K = 9): the sieve limit jumps at a cube
//  10. N = 3000 (the handmade judge test)
//  11. N = 999999 and 12. N = 1000000: just below and at a perfect square
//  13. N = 720720 (many divisors: many equal-quotient blocks)
//  14. N = 9999991 (a prime) and 15. N = 10000000 (the largest the brute force handles quickly)
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
using namespace std;

int main(int argc, char** argv) {
    unsigned long long seed = argc > 1 ? strtoull(argv[1], nullptr, 10) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    mt19937_64 rng(seed);
    if (mode == "edge") {
        const long long edge[] = {1, 2, 3, 5, 6, 8, 7, 26, 27, 3000, 999999, 1000000, 720720, 9999991, 10000000};
        const unsigned long long cnt = sizeof(edge) / sizeof(edge[0]);
        if (seed < 1 || seed > cnt) return 3;
        printf("%lld\n", edge[seed - 1]);
        return 0;
    }
    if (mode == "max") {
        const long long LIM = 10000000000LL;
        long long n;
        switch (seed % 5) {
            case 0: n = LIM; break;
            case 1: n = LIM - 1; break;
            case 2: n = 9000000000LL + (long long)(rng() % 1000000001ULL); break;
            case 3: n = 4294967296LL; break;
            default: n = 10LL * 998244353LL; break;
        }
        printf("%lld\n", n);
        return 0;
    }
    printf("%lld\n", 1 + (long long)(rng() % 200000));
    return 0;
}
