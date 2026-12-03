// Test generator for CSES 1649 Dynamic Range Minimum Queries (n, q <= 2e5, 1 <= x_i, u <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n q", x_1 .. x_n, then q lines "1 k u" or "2 a b".
//   small  n <= 12, q <= 12 (readable); values in 1..5 (many ties) or 1..1e9
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = q = 2e5; shape by seed % 3: 0 random, 1 every update at position 1 and every question [1, n],
//          2 one-element and two-element questions next to updated positions
// Edge cases:
//   1. n = 1: a question, a set, the question again
//   2. n = 2: questions [1, 1], [2, 2], [1, 2], then the minimum moves by a set
//   3. the worked example of the topic page (n = 8): a query split into several nodes, then a set inside it
//   4. a set to a LARGER value that removes the old minimum (the answer must go up)
//   5. the minimum at the first, then at the last position of a question; n = 7 (not a power of two)
//   6. all values equal, sets to the same value
//   7. values 1e9 and 1 (min must not be capped, no overflow from an INF identity)
//   8. every question [l, n] and [1, r] for n = 9 (each node is fully covered, partly covered or outside)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <tuple>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

using Q = tuple<int, long long, long long>;
void print(const vector<long long> &x, const vector<Q> &qs) {
    cout << x.size() << ' ' << qs.size() << '\n';
    for (size_t i = 0; i < x.size(); ++i) cout << x[i] << (i + 1 < x.size() ? ' ' : '\n');
    for (auto [t, a, b] : qs) cout << t << ' ' << a << ' ' << b << '\n';
}

bool edge(int c) {
    const long long B = 1000000000;
    switch (c) {
        case 1: print({7}, {{2, 1, 1}, {1, 1, 3}, {2, 1, 1}}); return true;
        case 2: print({4, 2}, {{2, 1, 1}, {2, 2, 2}, {2, 1, 2}, {1, 1, 1}, {2, 1, 2}, {1, 1, 9}, {2, 1, 2}}); return true;
        case 3: print({5, 3, 7, 2, 6, 1, 4, 8}, {{2, 2, 7}, {1, 6, 9}, {2, 2, 7}, {2, 1, 8}}); return true;
        case 4: print({4, 1, 6, 5, 3}, {{2, 1, 5}, {1, 2, 9}, {2, 1, 5}, {1, 5, 8}, {2, 1, 5}}); return true;
        case 5: print({2, 5, 6, 7, 8, 9, 1}, {{2, 1, 6}, {2, 2, 7}, {2, 1, 7}, {1, 7, 10}, {2, 2, 7}}); return true;
        case 6: print({3, 3, 3, 3, 3, 3}, {{2, 1, 6}, {1, 3, 3}, {2, 2, 5}, {2, 3, 3}}); return true;
        case 7: print({B, B, 1, B, B}, {{2, 1, 2}, {2, 1, 5}, {2, 4, 5}, {1, 3, B}, {2, 1, 5}}); return true;
        case 8: {
            vector<long long> x = {9, 4, 8, 6, 2, 7, 5, 3, 10};
            vector<Q> qs;
            for (int l = 1; l <= 9; ++l) qs.push_back({2, l, 9});
            for (int r = 1; r <= 9; ++r) qs.push_back({2, 1, r});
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
    vector<Q> qs;
    if (mode == "max") {
        const int N = 200000;
        const long long B = 1000000000;
        int shape = seed % 3;
        for (int i = 0; i < N; ++i) x.push_back(rnd(1, B));
        for (int i = 0; i < N; ++i) {
            bool upd = rnd(0, 1);
            if (shape == 1) qs.push_back(upd ? Q{1, 1, rnd(1, B)} : Q{2, 1, N});
            else if (shape == 2) {
                int p = rnd(1, N - 1);
                qs.push_back(upd ? Q{1, p, rnd(1, B)} : Q{2, p, p + rnd(0, 1)});
            } else {
                int a = rnd(1, N), b = rnd(1, N);
                qs.push_back(upd ? Q{1, a, rnd(1, B)} : Q{2, min(a, b), max(a, b)});
            }
        }
    } else {
        int n = rnd(1, 12), q = rnd(1, 12);
        long long hi = rnd(0, 1) ? 5 : 1000000000;
        for (int i = 0; i < n; ++i) x.push_back(rnd(1, hi));
        for (int i = 0; i < q; ++i) {
            if (rnd(0, 2) == 0) qs.push_back({1, rnd(1, n), rnd(1, hi)});
            else {
                int a = rnd(1, n);
                qs.push_back({2, a, rnd(a, n)});
            }
        }
    }
    print(x, qs);
    return 0;
}
