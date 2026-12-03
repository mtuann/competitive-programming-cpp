// Test generator for Library Checker Sum of Multiplicative Function: T, then T lines "N a b" with
// f(p^e) = a e + b p, 0 <= a, b < 469762049; T = 1 allows N <= 10^11, otherwise T sqrt(N) <= 10^5.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  T in [1, 5], N in [1, 2000], a and b random (half of the time below 10)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    by seed % 5: T = 1, N = 10^11, a and b random; T = 1, N = 10^11, a = b = 469762048 (every
//          residue at its largest); T = 10^4 with N = 100; T = 100 with N = 10^6; T = 10 with N = 10^8
// Edge cases:
//   1. the first statement sample (T = 10, N = 1..10, a = 2, b = 3)
//   2. T = 1, N = 1 (only f(1) = 1)
//   3. a = b = 0: f(i) = 0 for every i >= 2, the answer is 1 for every N
//   4. a = 1, b = 0: f(p^e) = e; N = 1, 2, 3, 4, 8, 9, 16, 27, 32, 1000 end at prime powers, where
//      f(p^e) is not f(p)^e (a solution that forgets the f(p^(e+1)) term fails at N = 4)
//   5. a = 0, b = 1: f(p^e) = p (not p^e), N up to 1000
//   6. a = b = 469762048 (the largest residues), N = 2..12
//   7. T = 1000, every N from 1 to 1000 with random a, b (T sqrt(N) about 3.2 * 10^4)
//   8. N = 10^6 with random a, b (the largest the brute force handles quickly)
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;
typedef unsigned long long u64;
const u64 MOD = 469762049;

struct Case { long long n; u64 a, b; };
void print(const vector<Case>& v) {
    printf("%d\n", (int)v.size());
    for (const Case& c : v) printf("%lld %llu %llu\n", c.n, c.a, c.b);
}

int main(int argc, char** argv) {
    unsigned long long seed = argc > 1 ? strtoull(argv[1], nullptr, 10) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    mt19937_64 rng(seed);
    auto res = [&]() { return rng() % MOD; };
    vector<Case> v;
    if (mode == "edge") {
        switch (seed) {
            case 1: for (long long n = 1; n <= 10; ++n) v.push_back({n, 2, 3}); break;
            case 2: v.push_back({1, res(), res()}); break;
            case 3: for (long long n : {1, 2, 10, 1000}) v.push_back({n, 0, 0}); break;
            case 4: for (long long n : {1, 2, 3, 4, 8, 9, 16, 27, 32, 1000}) v.push_back({n, 1, 0}); break;
            case 5: for (long long n : {1, 4, 30, 1000}) v.push_back({n, 0, 1}); break;
            case 6: for (long long n = 2; n <= 12; ++n) v.push_back({n, MOD - 1, MOD - 1}); break;
            case 7: for (long long n = 1; n <= 1000; ++n) v.push_back({n, res(), res()}); break;
            case 8: v.push_back({1000000, res(), res()}); break;
            default: return 3;
        }
        print(v);
        return 0;
    }
    if (mode == "max") {
        switch (seed % 5) {
            case 0: v.push_back({100000000000LL, res(), res()}); break;
            case 1: v.push_back({100000000000LL, MOD - 1, MOD - 1}); break;
            case 2: for (int i = 0; i < 10000; ++i) v.push_back({100, res(), res()}); break;
            case 3: for (int i = 0; i < 100; ++i) v.push_back({1000000, res(), res()}); break;
            default: for (int i = 0; i < 10; ++i) v.push_back({100000000, res(), res()}); break;
        }
        print(v);
        return 0;
    }
    int T = 1 + (int)(rng() % 5);
    for (int i = 0; i < T; ++i) {
        bool tiny = rng() % 2;
        v.push_back({1 + (long long)(rng() % 2000), tiny ? rng() % 10 : res(), tiny ? rng() % 10 : res()});
    }
    print(v);
    return 0;
}
