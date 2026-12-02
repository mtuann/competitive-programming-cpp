// Test generator for CSES 1647 Static Range Minimum Queries (n, q <= 2e5, 1 <= x_i <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n q", x_1 .. x_n, then q lines "a b".
//   small  n <= 12, q <= 10 (readable); values in 1..5 (many ties) or 1..1e9
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = q = 2e5; shape by seed % 3: 0 random values and ranges, 1 decreasing values with every
//          question [1, n] (the longest block, k = 17), 2 random values with one- and two-element questions
// Edge cases:
//   1. n = 1, the question [1, 1] (only row k = 0 exists)
//   2. n = 2: questions [1, 1], [2, 2], [1, 2]
//   3. a power of two, n = 8, every question [1, 8] and [1, 4]: the two blocks coincide (no overlap)
//   4. n = 7 (not a power of two): [1, 7] uses two overlapping blocks of length 4
//   5. the minimum at the first, then at the last position of a question
//   6. all values equal
//   7. values 1e9 and 1
//   8. lengths 1, 2, 3, ..., n from position 1 (every k and every lg[len])
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <utility>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<long long> &x, const vector<pair<int, int>> &qs) {
    cout << x.size() << ' ' << qs.size() << '\n';
    for (size_t i = 0; i < x.size(); ++i) cout << x[i] << (i + 1 < x.size() ? ' ' : '\n');
    for (auto [a, b] : qs) cout << a << ' ' << b << '\n';
}

bool edge(int c) {
    const long long B = 1000000000;
    switch (c) {
        case 1: print({7}, {{1, 1}}); return true;
        case 2: print({4, 2}, {{1, 1}, {2, 2}, {1, 2}}); return true;
        case 3: print({8, 6, 7, 5, 3, 9, 4, 2}, {{1, 8}, {1, 4}, {5, 8}}); return true;
        case 4: print({5, 2, 7, 1, 3, 6, 4}, {{1, 7}, {2, 7}, {1, 6}}); return true;
        case 5: print({2, 5, 6, 7, 8, 1}, {{1, 5}, {2, 6}, {1, 6}}); return true;
        case 6: print({3, 3, 3, 3, 3, 3}, {{1, 6}, {2, 5}, {3, 3}}); return true;
        case 7: print({B, B, 1, B, B}, {{1, 2}, {1, 5}, {4, 5}, {3, 3}}); return true;
        case 8: {
            vector<long long> x = {9, 4, 8, 6, 2, 7, 5, 3, 10, 1, 11};
            vector<pair<int, int>> qs;
            for (int len = 1; len <= (int)x.size(); ++len) qs.push_back({1, len});
            print(x, qs);
            return true;
        }
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<long long> x;
    vector<pair<int, int>> qs;
    if (mode == "max") {
        const int N = 200000;
        const long long B = 1000000000;
        int shape = seed % 3;
        for (int i = 0; i < N; ++i) x.push_back(shape == 1 ? B - i : rnd(1, B));
        for (int i = 0; i < N; ++i) {
            if (shape == 1) qs.push_back({1, N});
            else if (shape == 2) {
                int p = rnd(1, N - 1);
                qs.push_back({p, p + (int)rnd(0, 1)});
            } else {
                int a = rnd(1, N), b = rnd(1, N);
                qs.push_back({min(a, b), max(a, b)});
            }
        }
    } else {
        int n = rnd(1, 12), q = rnd(1, 10);
        long long hi = rnd(0, 1) ? 5 : 1000000000;
        for (int i = 0; i < n; ++i) x.push_back(rnd(1, hi));
        for (int i = 0; i < q; ++i) {
            int a = rnd(1, n);
            qs.push_back({a, (int)rnd(a, n)});
        }
    }
    print(x, qs);
    return 0;
}
