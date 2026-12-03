// Test generator for CSES 3402 Minimum Cost Pairs (2 <= n <= 2e5, 1 <= x_i <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n and the n numbers.
//   small  n 2..10, values 1..12 (repeats likely; the brute force tries every set of pairs)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 2e5 (or 2e5 - 1 when seed % 5 == 4); shape by seed % 5: 0 random 1..1e9, 1 gaps 2, 1, 2, 1, ... (every
//          step takes back an earlier choice), 2 all equal, 3 growing gaps 1, 2, 3, ... in shuffled order
//          (long merged nodes), 4 odd n with values near 1e9 (the last number is never paired)
// Edge cases:
//   1. n = 2 (one pair)
//   2. n = 3 (the middle number pairs with its nearer neighbour)
//   3. all numbers equal (every answer 0)
//   4. 0 5 6 11 shifted by 1: gaps 5 1 5, k = 2 must give back the gap 1 (answer 1 10)
//   5. the sample
//   6. values 1 and 1e9 alternating (costs near 1e9 * k: beyond 32 bits)
//   7. unsorted input with repeats, n = 10
//   8. gaps 1 2 1 2 1 (two regrets in a row), n = 6
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<long long> &x) {
    cout << x.size() << '\n';
    for (size_t i = 0; i < x.size(); ++i) cout << x[i] << (i + 1 < x.size() ? ' ' : '\n');
}

bool edge(int c) {
    switch (c) {
        case 1: print({7, 3}); return true;
        case 2: print({1, 10, 4}); return true;
        case 3: print({5, 5, 5, 5, 5}); return true;
        case 4: print({1, 6, 7, 12}); return true;
        case 5: print({3, 1, 2, 7, 9, 3, 4, 7}); return true;
        case 6: print({1, 1000000000, 1, 1000000000, 1, 1000000000, 1000000000, 1}); return true;
        case 7: print({9, 2, 9, 4, 4, 1, 12, 2, 7, 9}); return true;
        case 8: print({1, 2, 4, 5, 7, 8}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    unsigned long long seed = argc > 1 ? strtoull(argv[1], nullptr, 10) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        int s = seed % 5, n = s == 4 ? 199999 : 200000;
        vector<long long> x(n);
        if (s == 0) for (auto &v : x) v = rnd(1, 1000000000);
        if (s == 1) { long long cur = 1; for (int i = 0; i < n; ++i) x[i] = cur, cur += i % 2 ? 1 : 2; }
        if (s == 2) for (auto &v : x) v = 777;
        if (s == 3) {
            vector<long long> g(n - 1);
            for (int i = 0; i < n - 1; ++i) g[i] = i % 5000 + 1;
            shuffle(g.begin(), g.end(), rng);
            x[0] = 1;
            for (int i = 1; i < n; ++i) x[i] = x[i - 1] + g[i - 1];
        }
        if (s == 4) for (auto &v : x) v = rnd(999000000, 1000000000);
        shuffle(x.begin(), x.end(), rng);
        print(x);
        return 0;
    }
    int n = (int)rnd(2, 10);
    vector<long long> x(n);
    for (auto &v : x) v = rnd(1, 12);
    print(x);
    return 0;
}
