// Test generator for Codeforces 896C Willem, Chtholly and Seniorious. The input is one line
// "n m seed vmax" (1 <= n, m <= 10^5, 0 <= seed < 10^9 + 7, 1 <= vmax <= 10^9); the array and the
// operations come from the statement's rnd(), so a test is only these four numbers.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n 1..12, m 1..20, random seed; by seed % 3: vmax 1..3 (many equal values, x-th power
//          sums mod 1..3), vmax 1..50, or vmax up to 10^9
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = m = 10^5, random seed; by seed % 3: vmax = 10^9, vmax = 1 (every x and y is 1),
//          or vmax = 2
// Edge cases:
//   1. statement sample 1 (10 10 7 9: answers 2 1 0 3)
//   2. statement sample 2 (10 10 9 9: answers 1 1 3 3)
//   3. n = m = 1, seed 0, vmax 1 (one element, mod 1 power sums are 0)
//   4. seed = 10^9 + 6 (the largest), vmax = 10^9
//   5. n = 1, m = 30, vmax = 10^9 (every operation covers the whole array)
//   6. n = 30, m = 30, seed 0, vmax = 10^9 (values grow with additions up to about 3 * 10^10)
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(long long n, long long m, long long seed, long long vmax) { printf("%lld %lld %lld %lld\n", n, m, seed, vmax); }

bool edge(int c) {
    switch (c) {
        case 1: print(10, 10, 7, 9); break;
        case 2: print(10, 10, 9, 9); break;
        case 3: print(1, 1, 0, 1); break;
        case 4: print(8, 20, 1000000006, 1000000000); break;
        case 5: print(1, 30, 123456789, 1000000000); break;
        case 6: print(30, 30, 0, 1000000000); break;
        default: return false;
    }
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    long long s = rnd(0, 1000000006);
    if (mode == "max") {
        int kind = (int)(seed % 3);
        print(100000, 100000, s, kind == 0 ? 1000000000 : kind == 1 ? 1 : 2);
        return 0;
    }
    int kind = (int)(seed % 3);
    print(rnd(1, 12), rnd(1, 20), s, kind == 0 ? rnd(1, 3) : kind == 1 ? rnd(1, 50) : rnd(1, 1000000000));
    return 0;
}
