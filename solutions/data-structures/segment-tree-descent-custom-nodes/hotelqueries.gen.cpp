// Test generator for CSES 1143 Hotel Queries (1 <= n, m <= 2e5, 1 <= h_i, r_i <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n m, then h_1 .. h_n, then r_1 .. r_m.
//   small  n, m <= 10; rooms in 1..6 so that hotels fill up and some groups get 0
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = m = 2e5; shape by seed % 3: 0 random values in 1..1e9, 1 every hotel 1e9 and every group 1e9
//          (each group empties the first hotel: answers 1, 2, 3, ...), 2 rooms increasing with i and groups
//          of 1 (the answer stays in the right half for long)
// Edge cases:
//   1. n = m = 1, the group fits exactly (answer 1, the hotel becomes empty)
//   2. n = m = 1, the group does not fit (answer 0)
//   3. the sample of the statement
//   4. only the last hotel is large enough (descent goes right at every level), n = 9
//   5. all groups need 1e9 rooms and all hotels have 1e9 (answers 1..n, then 0)
//   6. the first hotel stays the answer until it is empty, then the next one
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<long long> &h, const vector<long long> &r) {
    string s = to_string(h.size()) + " " + to_string(r.size()) + "\n";
    for (size_t i = 0; i < h.size(); ++i) s += to_string(h[i]) + (i + 1 < h.size() ? " " : "\n");
    for (size_t i = 0; i < r.size(); ++i) s += to_string(r[i]) + (i + 1 < r.size() ? " " : "\n");
    cout << s;
}

bool edge(int c) {
    const long long B = 1000000000;
    switch (c) {
        case 1: print({5}, {5}); return true;
        case 2: print({5}, {6}); return true;
        case 3: print({3, 2, 4, 1, 5, 5, 2, 6}, {4, 4, 7, 1, 1}); return true;
        case 4: print({1, 1, 1, 1, 1, 1, 1, 1, 9}, {5, 4, 1, 1}); return true;
        case 5: print(vector<long long>(5, B), vector<long long>(7, B)); return true;
        case 6: print({3, 3, 3}, {1, 1, 1, 1, 2, 2, 2, 1, 1}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<long long> h, r;
    if (mode == "max") {
        const int N = 200000;
        int shape = seed % 3;
        for (int i = 1; i <= N; ++i) {
            h.push_back(shape == 0 ? rnd(1, 1000000000) : shape == 1 ? 1000000000 : i);
            r.push_back(shape == 0 ? rnd(1, 1000000000) : shape == 1 ? 1000000000 : 1);
        }
    } else {
        int n = rnd(1, 10), m = rnd(1, 10);
        for (int i = 0; i < n; ++i) h.push_back(rnd(1, 6));
        for (int i = 0; i < m; ++i) r.push_back(rnd(1, 6));
    }
    print(h, r);
    return 0;
}
