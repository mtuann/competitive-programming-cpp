// Test generator for Library Checker Counting Primes: one integer N (1 <= N <= 10^11).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  N random in [1, 100000]
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    by seed % 5: N = 10^11; N = 10^11 - 1; N random in [10^10, 10^11]; N = 316227^2 (a perfect
//          square: sqrt(N) is itself a value of Q_N); N = 99999999977 (a prime close to 10^11)
// Edge cases (all small enough for the brute force):
//   1. N = 1 (no prime: answer 0)       2. N = 2         3. N = 3       4. N = 4 (the first square of a prime)
//   5. N = 10, 6. N = 100 (the statement samples); 7. N = 57, 8. N = 101, 9. N = 199 (judge tests)
//  10. N = 120, 11. N = 121, 12. N = 122: around 11^2 (sqrt(N) changes, 11 starts to sieve)
//  13. N = 132 = 11 * 12: Q_N has the value 11 twice in the naive "small and large" split
//  14. N = 9999991 (a prime), 15. N = 10^7 (the largest the brute force handles quickly)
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
        const long long edge[] = {1, 2, 3, 4, 10, 100, 57, 101, 199, 120, 121, 122, 132, 9999991, 10000000};
        const unsigned long long cnt = sizeof(edge) / sizeof(edge[0]);
        if (seed < 1 || seed > cnt) return 3;
        printf("%lld\n", edge[seed - 1]);
        return 0;
    }
    if (mode == "max") {
        const long long LIM = 100000000000LL;
        long long n;
        switch (seed % 5) {
            case 0: n = LIM; break;
            case 1: n = LIM - 1; break;
            case 2: n = 10000000000LL + (long long)(rng() % 90000000001ULL); break;
            case 3: n = 316227LL * 316227LL; break;
            default: n = 99999999977LL; break;
        }
        printf("%lld\n", n);
        return 0;
    }
    printf("%lld\n", 1 + (long long)(rng() % 100000));
    return 0;
}
