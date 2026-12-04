// Test generator for UVa 11582 Colossal Fibonacci Numbers!: t cases "a b n", 0 <= a, b < 2^64 (not both 0),
// 1 <= n <= 1000, t <= 10000.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  t in [1, 6]; a, b small (a^b often <= 10^5, so the brute force walks it exactly) or, one time in
//          three, a and b random 64-bit; n in [1, 60]
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    t = 10000, a and b random 64-bit (some 2^64 - 1); n by seed % 3: random in [1, 1000];
//          all n = 1000 (pi = 1500); n cycling through 1..1000
// Edge cases:
//   1. the statement sample
//   2. n = 1 (every answer is 0), with a = 0, a = 1, b = 0 and huge a, b
//   3. a = 0, b >= 1 (a^b = 0, F(0) = 0) and b = 0, a >= 1 (a^0 = 1, F(1) = 1) for n = 2, 7, 1000
//   4. the periods 6n: n = 10, 50, 250 (n = 2 * 5^k) with a^b just below, at and above the period
//   5. a a multiple of pi(n): n = 1000, a = 1500, 3000, 1500 * 10^15 (exponent = 0 mod pi(n))
//   6. b = 1 and a near 2^64 for primes n = 997, 991, 2, 5 (pi = 1996, 990, 3, 20)
//   7. a = b = 2^64 - 1 for every n from 1 to 1000
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;
typedef unsigned long long u64;

int main(int argc, char** argv) {
    u64 seed = argc > 1 ? strtoull(argv[1], nullptr, 10) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    mt19937_64 rng(seed);
    const u64 M = ~0ULL;
    vector<vector<u64>> cs;
    if (mode == "edge") {
        switch (seed) {
            case 1: cs = {{1, 1, 2}, {2, 3, 1000}, {M, M, 1000}}; break;
            case 2: cs = {{0, 5, 1}, {1, M, 1}, {9, 0, 1}, {M, M, 1}}; break;
            case 3: cs = {{0, 1, 2}, {0, M, 7}, {0, 3, 1000}, {5, 0, 2}, {M, 0, 7}, {1, 0, 1000}}; break;
            case 4: cs = {{59, 1, 10}, {60, 1, 10}, {61, 1, 10}, {299, 1, 50}, {300, 1, 50}, {301, 1, 50}, {1499, 1, 250}, {1500, 1, 250}, {1501, 1, 250}}; break;
            case 5: cs = {{1500, 1, 1000}, {3000, 7, 1000}, {1500000000000000000ULL, M, 1000}, {1500, 0, 1000}}; break;
            case 6: cs = {{M, 1, 997}, {M - 1, 1, 991}, {M, 1, 2}, {M, 1, 5}, {M - 2, 1, 997}}; break;
            case 7:
                for (u64 n = 1; n <= 1000; ++n) cs.push_back({M, M, n});
                break;
            default: return 3;
        }
    } else if (mode == "max") {
        for (int i = 0; i < 10000; ++i) {
            u64 a = rng() % 10 == 0 ? M : rng(), b = rng() % 10 == 0 ? M : rng();
            u64 n = seed % 3 == 0 ? 1 + rng() % 1000 : seed % 3 == 1 ? 1000 : 1 + i % 1000;
            cs.push_back({a, b, n});
        }
    } else {
        int t = 1 + rng() % 6;
        for (int i = 0; i < t; ++i) {
            u64 a, b;
            if (rng() % 3 == 0) a = rng(), b = rng();
            else a = rng() % 12, b = rng() % 6;
            if (a == 0 && b == 0) b = 1;
            cs.push_back({a, b, 1 + rng() % 60});
        }
    }
    printf("%zu\n", cs.size());
    for (auto& c : cs) printf("%llu %llu %llu\n", c[0], c[1], c[2]);
    return 0;
}
