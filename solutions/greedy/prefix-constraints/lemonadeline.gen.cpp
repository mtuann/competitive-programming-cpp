// Test generator for USACO 2018 Open Silver "Lemonade Line" (1 <= n <= 1e5, 0 <= w_i <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, then w_1..w_n.
//   small  n <= 8, w in [0, 8] (the answer depends on the order of small tolerances)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1e5; shape by seed % 4: 0 random up to 1e9, 1 all 1e9 (everyone joins), 2 all 0 (one cow),
//          3 w = 0, 1, ..., n - 1 shuffled (the answer is about n / 2)
// Edge cases:
//   1. n = 1, w = 0: the line is empty, so she joins (1)
//   2. all w = 0: only the first cow joins (1)
//   3. every w >= n - 1: everyone joins (n)
//   4. sample: 7 1 400 2 2 (3)
//   5. w = 0 1 2 3 4 5 (3): the greedy stops in the middle
//   6. ascending input order is the worst order: 0 0 5 5 5 (3, ascending would give 4)
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <numeric>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<long long> &w) {
    cout << w.size() << '\n';
    for (size_t i = 0; i < w.size(); i++) cout << w[i] << (i + 1 == w.size() ? '\n' : ' ');
}

bool edge(int c) {
    switch (c) {
        case 1: print({0}); return true;
        case 2: print({0, 0, 0, 0}); return true;
        case 3: print({5, 7, 6, 5, 9, 5}); return true;
        case 4: print({7, 1, 400, 2, 2}); return true;
        case 5: print({0, 1, 2, 3, 4, 5}); return true;
        case 6: print({0, 0, 5, 5, 5}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<long long> w;
    if (mode == "max") {
        const int N = 100000;
        int shape = seed % 4;
        if (shape == 0) for (int i = 0; i < N; i++) w.push_back(rnd(0, 1000000000));
        else if (shape == 1) w.assign(N, 1000000000);
        else if (shape == 2) w.assign(N, 0);
        else {
            w.resize(N);
            iota(w.begin(), w.end(), 0);
            shuffle(w.begin(), w.end(), rng);
        }
    } else {
        int n = rnd(1, 8);
        for (int i = 0; i < n; i++) w.push_back(rnd(0, 8));
    }
    print(w);
    return 0;
}
