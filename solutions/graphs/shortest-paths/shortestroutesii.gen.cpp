// Test generator for CSES 1672 Shortest Routes II (1 <= n <= 500, 1 <= m <= n^2, 1 <= q <= 1e5, two-way roads a b c
// with 1 <= c <= 1e9; parallel roads and roads a = b are not excluded by the statement).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n m q", m roads, q queries.
//   small  n <= 7, random roads (often disconnected), weights 1..9 or 1..1e9, 1..8 queries
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 500, q = 1e5; shape by seed % 3: 0 m = 250 000 random roads; 1 a path 1 - 2 - ... - 500 of length-1e9
//          roads (answers up to 4.99e11) plus random heavy roads; 2 two halves with no road between them (half the
//          queries print -1)
// Edge cases:
//   1. n = 1, one road 1 - 1, query 1 1 (answer 0)
//   2. a query a = b with roads around it (answer 0, not a cycle length)
//   3. no route between the two cities (-1)
//   4. three parallel roads 1 - 2 (9, 3, 7): the shortest counts, in both directions
//   5. a path of 6 roads of length 1e9 (6e9 does not fit in int)
//   6. the direct road is longer than a detour through a higher-numbered city (k order matters)
//   7. a road listed as 2 1 is used from 1 to 2 (two-way)
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <tuple>
#include <utility>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
using R = tuple<int, int, long long>;

void print(int n, const vector<R> &e, const vector<pair<int, int>> &q) {
    cout << n << ' ' << e.size() << ' ' << q.size() << '\n';
    for (auto [a, b, c] : e) cout << a << ' ' << b << ' ' << c << '\n';
    for (auto [a, b] : q) cout << a << ' ' << b << '\n';
}

bool edge(int k) {
    const long long G = 1000000000;
    switch (k) {
        case 1: print(1, {{1, 1, 4}}, {{1, 1}}); return true;
        case 2: print(3, {{1, 2, 2}, {2, 3, 2}, {3, 1, 2}}, {{2, 2}, {1, 3}}); return true;
        case 3: print(4, {{1, 2, 1}, {3, 4, 1}}, {{1, 4}, {4, 1}, {3, 4}}); return true;
        case 4: print(2, {{1, 2, 9}, {2, 1, 3}, {1, 2, 7}}, {{1, 2}, {2, 1}}); return true;
        case 5: print(7, {{1, 2, G}, {2, 3, G}, {3, 4, G}, {4, 5, G}, {5, 6, G}, {6, 7, G}}, {{1, 7}, {7, 1}, {2, 6}}); return true;
        case 6: print(4, {{1, 2, 10}, {1, 4, 1}, {4, 3, 1}, {3, 2, 1}}, {{1, 2}, {2, 1}, {2, 4}}); return true;
        case 7: print(2, {{2, 1, 5}}, {{1, 2}}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<R> e;
    vector<pair<int, int>> q;
    int n;
    if (mode == "max") {
        n = 500;
        int shape = seed % 3;
        if (shape == 0) {
            for (int i = 0; i < 250000; ++i) e.emplace_back(rnd(1, n), rnd(1, n), rnd(1, 1000000000));
        } else if (shape == 1) {
            for (int v = 1; v < n; ++v) e.emplace_back(v, v + 1, 1000000000);
            for (int i = 0; i < 1000; ++i) e.emplace_back(rnd(1, n), rnd(1, n), 1000000000);
        } else {
            for (int i = 0; i < 100000; ++i) {
                int h = rng() % 2;
                e.emplace_back(rnd(1, 250) + 250 * h, rnd(1, 250) + 250 * h, rnd(1, 1000000000));
            }
        }
        for (int i = 0; i < 100000; ++i) q.push_back({(int)rnd(1, n), (int)rnd(1, n)});
    } else {
        n = rnd(1, 7);
        long long maxc = rng() % 2 ? 9 : 1000000000;
        int m = rnd(1, n * n < 12 ? n * n : 12);
        for (int i = 0; i < m; ++i) e.emplace_back(rnd(1, n), rnd(1, n), rnd(1, maxc));
        int k = rnd(1, 8);
        for (int i = 0; i < k; ++i) q.push_back({(int)rnd(1, n), (int)rnd(1, n)});
    }
    print(n, e, q);
    return 0;
}
