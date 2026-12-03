// Test generator for VNOJ VOSFENCE (input "W B R K M"; B, R in 1..100, W in 0..100 since 60% of
// the tests have W = 0; K >= 1 and M >= 0 have no stated upper bound).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  W + B + R <= 12, K in 1..W+2, M in 0..B+R (M may be impossible: answer 0)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    W = B = R = 100; K by seed % 3: 0 random 1..101, 1 K = 1 (no white bar fits), 2 K = 10^12
//          (no window limit at all); M random in 0..199
// Edge cases (small enough for the brute force):
//   1. the statement sample 2 1 2 2 1 (answer 10)
//   2. W = 0: only the blue/red skeleton counts
//   3. K = 1 with white bars present (answer 0)
//   4. K larger than the whole fence (window rule never binds)
//   5. M = B + R - 1: blue and red must alternate everywhere
//   6. B = R = 1, many whites, small K
//   7. M larger than any skeleton can reach (answer 0)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(long long w, long long b, long long r, long long k, long long m) {
    cout << w << ' ' << b << ' ' << r << ' ' << k << ' ' << m << '\n';
}

bool edge(int k) {
    switch (k) {
        case 1: print(2, 1, 2, 2, 1); return true;
        case 2: print(0, 4, 3, 1, 3); return true;
        case 3: print(2, 3, 3, 1, 2); return true;
        case 4: print(5, 2, 3, 100, 1); return true;
        case 5: print(3, 3, 4, 2, 6); return true;
        case 6: print(9, 1, 1, 3, 0); return true;
        case 7: print(2, 2, 2, 3, 5); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        long long k = seed % 3 == 0 ? rnd(1, 101) : seed % 3 == 1 ? 1 : 1000000000000LL;
        print(100, 100, 100, k, rnd(0, 199));
        return 0;
    }
    long long b = rnd(1, 5), r = rnd(1, 5);
    long long w = rnd(0, 12 - b - r);
    if (rnd(0, 3) == 0) w = 0;
    print(w, b, r, rnd(1, w + 2), rnd(0, b + r));
    return 0;
}
