// Test generator for VNOJ NORMA (COCI 2014/2015 Norma).
// Limits: N <= 500000 (N >= 1 here), values in [1, 10^8]; the answer is taken modulo 10^9.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  N in 1..12, values in 1..6 by default, or in 1..10^8 for one seed in three (the mod matters)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 500000; by (seed - 1) % 4: random values up to 10^8; strictly increasing; all equal to 10^8;
//          a zigzag 1, 10^8, 2, 10^8 - 1, ... (min and max switch sides often)
// Edge cases:
//   1. N = 1, value 7 (answer 49)
//   2. the statement sample: 1 3 (answer 16)
//   3. N = 5, all values 10^8 (every product overflows 32 bits; reduced mod 10^9)
//   4. 1 2 3 4 5 6 7 8 (increasing: the max is always on the right)
//   5. 8 7 6 5 4 3 2 1 (decreasing)
//   6. 5 1 5 1 5 1 5 (alternating)
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<long long> &a) {
    string out = to_string(a.size()) + "\n";
    for (size_t i = 0; i < a.size(); ++i) out += to_string(a[i]) + (i + 1 < a.size() ? " " : "\n");
    fputs(out.c_str(), stdout);
}

int main(int argc, char **argv) {
    int seed = argc > 1 ? atoi(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed * 1000003ULL + 79);
    const long long V = 100000000;
    if (mode == "edge") {
        switch (seed) {
        case 1: print({7}); return 0;
        case 2: print({1, 3}); return 0;
        case 3: print({V, V, V, V, V}); return 0;
        case 4: print({1, 2, 3, 4, 5, 6, 7, 8}); return 0;
        case 5: print({8, 7, 6, 5, 4, 3, 2, 1}); return 0;
        case 6: print({5, 1, 5, 1, 5, 1, 5}); return 0;
        }
        return 3;
    }
    vector<long long> a;
    if (mode == "max") {
        const int N = 500000;
        int shape = (seed - 1) % 4;
        a.resize(N);
        for (int i = 0; i < N; ++i) {
            if (shape == 0) a[i] = rnd(1, V);
            else if (shape == 1) a[i] = i + 1;
            else if (shape == 2) a[i] = V;
            else a[i] = i % 2 ? V - i / 2 : i / 2 + 1;
        }
    } else {
        a.resize(rnd(1, 12));
        long long hi = seed % 3 == 0 ? V : 6;
        for (auto &x : a) x = rnd(1, hi);
    }
    print(a);
    return 0;
}
