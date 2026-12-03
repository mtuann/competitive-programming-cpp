// Test generator for Convolution (AtCoder practice2_f / Library Checker convolution_mod):
// N M, then a_0..a_{N-1} and b_0..b_{M-1}; 1 <= N, M <= 524288, 0 <= a_i, b_i < 998244353.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  N, M <= 10; by seed % 3: values in [0, 9] (readable), anywhere in [0, MOD), or MOD - 1 - [0, 2]
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    by seed % 4: N = M = 524288 random (result length 2^20 - 1, the largest transform);
//          N = M = 524288 all MOD - 1 (every product is the largest residue); N = 1, M = 524288;
//          N + M - 1 = 2^19 + 1 (just above a power of two: the padding doubles)
// Edge cases:
//   1. sample 1 (4 5 / 1 2 3 4 / 5 6 7 8 9)
//   2. sample 2 (10^7 * 10^7 = 10^14, reduced modulo the prime)
//   3. N = M = 1 with zeros
//   4. N = 1, M = 6: the result is a scaled copy of b
//   5. every value MOD - 1 (products near 10^18 before the reduction)
//   6. N + M - 1 = 9 = 2^3 + 1 (padding to 16, not 8)
//   7. N + M - 1 = 8 exactly a power of two (no extra padding)
//   8. leading and trailing zeros in both arrays
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;

const long long MOD = 998244353;
mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<long long>& a, const vector<long long>& b) {
    string out = to_string(a.size()) + " " + to_string(b.size()) + "\n";
    for (const auto* v : {&a, &b})
        for (size_t i = 0; i < v->size(); ++i) out += to_string((*v)[i]) + (i + 1 < v->size() ? " " : "\n");
    fputs(out.c_str(), stdout);
}

bool edge(int c) {
    switch (c) {
        case 1: print({1, 2, 3, 4}, {5, 6, 7, 8, 9}); break;
        case 2: print({10000000}, {10000000}); break;
        case 3: print({0}, {0}); break;
        case 4: print({7}, {1, 0, 2, MOD - 1, 5, 3}); break;
        case 5: print({MOD - 1, MOD - 1, MOD - 1}, {MOD - 1, MOD - 1}); break;
        case 6: print({1, 2, 3, 4, 5}, {6, 7, 8, 9, 10}); break;
        case 7: print({1, 1, 1, 1}, {2, 3, 4, 5, 6}); break;
        case 8: print({0, 0, 5, 0}, {0, 3, 0, 0, 0}); break;
        default: return false;
    }
    return true;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    int n, m;
    long long lo = 0, hi = MOD - 1;
    if (mode == "max") {
        int shape = (int)(seed % 4);
        n = m = 524288;
        if (shape == 1) lo = MOD - 1;
        if (shape == 2) n = 1;
        if (shape == 3) n = m = 262145;  // n + m - 1 = 2^19 + 1: padded to 2^20
    } else {
        n = (int)rnd(1, 10), m = (int)rnd(1, 10);
        int shape = (int)(seed % 3);
        if (shape == 0) hi = 9;
        if (shape == 2) lo = MOD - 3;
    }
    vector<long long> a(n), b(m);
    for (auto& x : a) x = rnd(lo, hi);
    for (auto& x : b) x = rnd(lo, hi);
    print(a, b);
}
