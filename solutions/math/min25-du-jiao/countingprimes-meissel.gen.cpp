// Test generator for Library Checker Counting Primes, Meissel-Lehmer kit: one integer N (1 <= N <= 10^11).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  N random in [1, 3000000]
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    by seed % 5: N = 10^11; N = 10^11 - 1; N random in [10^10, 10^11]; N = 4637^3 + 1 (just above
//          a prime cube: a = pi(cbrt N) has just grown); N = 99999999977 (a prime close to 10^11)
// Edge cases (all small enough for the brute force). The formula changes where a = pi(cbrt N) or
// b = pi(sqrt N) changes, and where phi leaves the table (a > 6, the 7th prime is 17):
//   1. N = 1 (answer 0)   2. N = 2   3. N = 3   4. N = 7, 5. N = 8 (2^3: a becomes 1), 6. N = 26, 7. N = 27 (3^3)
//   8. N = 10, 9. N = 100 (the statement samples; 100 is the page's worked example)
//  10. N = 120, 11. N = 121, 12. N = 122 (around 11^2: b grows)
//  13. N = 124, 14. N = 125 (5^3), 15. N = 343 (7^3), 16. N = 1331 (11^3), 17. N = 2197 (13^3: a = 6)
//  18. N = 4912, 19. N = 4913 (17^3: a = 7, the first phi call outside the table), 20. N = 30030, 21. N = 30031
//  22. N = 1000003 (a prime), 23. N = 10^7 (the largest the brute force handles quickly)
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
        const long long edge[] = {1,   2,   3,    7,    8,    26,   27,    10,    100,     120,     121,     122,
                                  124, 125, 343,  1331, 2197, 4912, 4913,  30030, 30031,   1000003, 10000000};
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
            case 3: n = 4637LL * 4637LL * 4637LL + 1; break;
            default: n = 99999999977LL; break;
        }
        printf("%lld\n", n);
        return 0;
    }
    printf("%lld\n", 1 + (long long)(rng() % 3000000));
    return 0;
}
