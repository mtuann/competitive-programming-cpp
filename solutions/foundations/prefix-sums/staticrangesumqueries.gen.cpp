// Test generator for CSES 1646 Static Range Sum Queries (n, q <= 2e5; the topic page allows |x_i| <= 1e9,
// CSES itself has x_i >= 1).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n q", x_1 .. x_n, then q lines "a b".
//   small  n, q <= 8 (readable); value modes: near 1e9 (sums overflow int), small negative, small positive
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = q = 2e5; shape by seed % 3: 0 random values and ranges, 1 every value 1e9 and every
//          question [1, n] (sum 2e14), 2 values -1e9..1e9 with one-element questions
// Edge cases:
//   1. n = 1, the question [1, 1]
//   2. n = 1, x = 1e9
//   3. five values 1e9, the question [1, 5]: the sum 5e9 overflows int
//   4. five values -1e9, the question [1, 5] (-5e9)
//   5. questions [1, 1], [n, n], [1, n] and [2, n - 1] on one array (each end touched)
//   6. positive and negative values whose sum is 0
//   7. all values equal, one question a = b at every position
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
        case 2: print({B}, {{1, 1}}); return true;
        case 3: print({B, B, B, B, B}, {{1, 5}}); return true;
        case 4: print({-B, -B, -B, -B, -B}, {{1, 5}, {2, 3}}); return true;
        case 5: print({3, 1, 4, 1, 5, 9}, {{1, 1}, {6, 6}, {1, 6}, {2, 5}}); return true;
        case 6: print({5, -2, -3, 7, -7}, {{1, 3}, {4, 5}, {1, 5}, {2, 4}}); return true;
        case 7: print({6, 6, 6, 6}, {{1, 1}, {2, 2}, {3, 3}, {4, 4}}); return true;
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
        for (int i = 0; i < N; ++i) x.push_back(shape == 1 ? B : shape == 2 ? rnd(-B, B) : rnd(1, B));
        for (int i = 0; i < N; ++i) {
            if (shape == 1) qs.push_back({1, N});
            else if (shape == 2) {
                int p = rnd(1, N);
                qs.push_back({p, p});
            } else {
                int a = rnd(1, N), b = rnd(1, N);
                qs.push_back({min(a, b), max(a, b)});
            }
        }
    } else {
        int n = rnd(1, 8), q = rnd(1, 8);
        int m = rnd(0, 9);
        for (int i = 0; i < n; ++i)
            x.push_back(m < 3 ? rnd(999999990, 1000000000) : m < 5 ? rnd(-9, 9) : rnd(1, 9));
        for (int i = 0; i < q; ++i) {
            int a = rnd(1, n);
            qs.push_back({a, (int)rnd(a, n)});
        }
    }
    print(x, qs);
    return 0;
}
