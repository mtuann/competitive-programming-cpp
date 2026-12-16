// Test generator for Codeforces 1741D - Masha and a Beautiful Tree.
// Limits: 1 <= t <= 10^4, m a power of two, 1 <= m <= 262144, p a permutation of 1..m, sum of m <= 3 * 10^5.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  t <= 5 tests with m in {1, 2, 4, 8}; half of them are fixable (built from 1..m by random
//          swaps of inner vertices), the others are random permutations (mostly -1)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    by (seed - 1) % 3: one test with m = 262144 that is fixable with many swaps; one random
//          permutation of size 262144 (answer -1); 9375 tests of m = 32 (sum of m = 3 * 10^5)
// Edge cases:
//   1. m = 1 (answer 0)
//   2. m = 2, reversed (answer 1)
//   3. the statement sample
//   4. m = 8 reversed: every inner vertex must swap (answer 7)
//   5. m = 4, 3 4 1 2 (only the root swaps, answer 1)
//   6. m = 4, 1 3 2 4: the halves interleave (answer -1)
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <numeric>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

// Apply random swaps to the sorted permutation: each inner vertex swaps with probability 1/2.
void scramble(vector<int> &a, int l, int r) {
    if (r - l == 1) return;
    int mid = (l + r) / 2;
    scramble(a, l, mid);
    scramble(a, mid, r);
    if (rng() & 1) rotate(a.begin() + l, a.begin() + mid, a.begin() + r);
}

vector<int> fixable(int m) {
    vector<int> a(m);
    iota(a.begin(), a.end(), 1);
    scramble(a, 0, m);
    return a;
}
vector<int> random_perm(int m) {
    vector<int> a(m);
    iota(a.begin(), a.end(), 1);
    shuffle(a.begin(), a.end(), rng);
    return a;
}

void print(const vector<vector<int>> &tests) {
    string out = to_string(tests.size()) + "\n";
    for (auto &a : tests) {
        out += to_string(a.size()) + "\n";
        for (size_t i = 0; i < a.size(); ++i) out += to_string(a[i]) + (i + 1 < a.size() ? " " : "\n");
    }
    fputs(out.c_str(), stdout);
}

bool edge(int id) {
    switch (id) {
    case 1: print({{1}}); return true;
    case 2: print({{2, 1}}); return true;
    case 3: print({{6, 5, 7, 8, 4, 3, 1, 2}, {3, 1, 4, 2}, {1}, {7, 8, 4, 3, 1, 2, 6, 5}}); return true;
    case 4: print({{8, 7, 6, 5, 4, 3, 2, 1}}); return true;
    case 5: print({{3, 4, 1, 2}}); return true;
    case 6: print({{1, 3, 2, 4}}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    int seed = argc > 1 ? atoi(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed * 1000003ULL + 53);
    if (mode == "edge") return edge(seed) ? 0 : 3;
    vector<vector<int>> tests;
    if (mode == "max") {
        int shape = (seed - 1) % 3;
        if (shape == 0) tests.push_back(fixable(262144));
        else if (shape == 1) tests.push_back(random_perm(262144));
        else
            for (int i = 0; i < 9375; ++i) tests.push_back(i % 2 ? fixable(32) : random_perm(32));
    } else {
        int t = (int)rnd(1, 5);
        for (int i = 0; i < t; ++i) {
            int m = 1 << rnd(0, 3);
            tests.push_back(rnd(0, 1) ? fixable(m) : random_perm(m));
        }
    }
    print(tests);
    return 0;
}
