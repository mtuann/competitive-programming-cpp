// Test generator for Library Checker Unionfind with Potential (1 <= N, Q <= 2e5, 0 <= u, v < N, 0 <= x < 998244353).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "N Q", then Q lines "0 u v x" or "1 u v".
//   small  N <= 8, Q <= 15; about half of the relations agree with a hidden sequence, so both answers 1 and 0 appear
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = Q = 2e5; shape by seed % 3: 0 random relations from a hidden sequence plus queries, 1 a path
//          N-1 -> ... -> 0 built from the far end (deep trees without union by size) then queries on far pairs,
//          2 relations with random x (many contradictions) mixed with queries
// Edge cases:
//   1. N = 1: "a_0 = a_0 + 0" is valid, "a_0 = a_0 + 5" is not, the query 0 0 prints 0
//   2. the official sample
//   3. a rejected relation must not be stored: 0 0 1 5, 0 0 1 7 (rejected), then the query prints 5, not 7
//   4. queries before any relation: -1 for u != v, 0 for u == v
//   5. wrap-around: x = 998244352 along a path of 4, so the differences reduce modulo 998244353
//   6. two components with nonzero offsets on both sides joined by a relation between their deepest members (sign of the swap)
//   7. a cycle closed consistently (answer 1) and then inconsistently (answer 0)
//   8. N = 200000, relations only between 0 and N-1 and queries on untouched elements
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

const long long MOD = 998244353;
mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

struct Op { int t, u, v; long long x; };

void print(int n, const vector<Op> &ops) {
    cout << n << ' ' << ops.size() << '\n';
    for (const Op &o : ops) {
        if (o.t == 0) cout << "0 " << o.u << ' ' << o.v << ' ' << o.x << '\n';
        else cout << "1 " << o.u << ' ' << o.v << '\n';
    }
}

long long md(long long x) { return ((x % MOD) + MOD) % MOD; }

void random_ops(int n, int q, long long range, int consistent_pct) {
    vector<long long> a(n);
    for (auto &v : a) v = rnd(0, range);
    vector<Op> ops;
    for (int i = 0; i < q; ++i) {
        int u = (int)rnd(0, n - 1), v = (int)rnd(0, n - 1);
        if (rnd(0, 1)) {
            long long x = rnd(1, 100) <= consistent_pct ? md(a[u] - a[v]) : md(rnd(0, range));
            ops.push_back({0, u, v, x});
        } else {
            ops.push_back({1, u, v, 0});
        }
    }
    print(n, ops);
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "small") {
        random_ops((int)rnd(1, 8), (int)rnd(1, 15), rnd(0, 1) ? 6 : MOD - 1, 50);
    } else if (mode == "edge") {
        if (seed == 1) {
            print(1, {{0, 0, 0, 0}, {0, 0, 0, 5}, {1, 0, 0, 0}});
        } else if (seed == 2) {
            print(4, {{0, 1, 0, 9}, {1, 0, 2, 0}, {0, 2, 1, 90}, {0, 2, 0, 99}, {0, 0, 2, 123},
                      {0, 3, 1, 990}, {1, 0, 2, 0}, {1, 2, 0, 0}, {1, 3, 0, 0}, {1, 1, 1, 0}});
        } else if (seed == 3) {
            print(2, {{0, 0, 1, 5}, {0, 0, 1, 7}, {1, 0, 1, 0}, {1, 1, 0, 0}});
        } else if (seed == 4) {
            print(3, {{1, 0, 1, 0}, {1, 2, 2, 0}, {1, 2, 0, 0}});
        } else if (seed == 5) {
            print(4, {{0, 1, 0, MOD - 1}, {0, 2, 1, MOD - 1}, {0, 3, 2, MOD - 1}, {1, 3, 0, 0},
                      {1, 0, 3, 0}, {0, 3, 0, MOD - 3}, {0, 0, 3, MOD - 3}});
        } else if (seed == 6) {
            print(6, {{0, 1, 0, 4}, {0, 2, 1, 7}, {0, 4, 3, 10}, {0, 5, 4, 20}, {0, 2, 5, 1},
                      {1, 0, 3, 0}, {1, 5, 2, 0}, {1, 3, 1, 0}, {1, 2, 4, 0}});
        } else if (seed == 7) {
            print(3, {{0, 0, 1, 3}, {0, 1, 2, 4}, {0, 0, 2, 7}, {0, 2, 0, 7}, {1, 2, 0, 0}});
        } else if (seed == 8) {
            int n = 200000;
            print(n, {{0, 0, n - 1, 42}, {1, n - 1, 0, 0}, {1, 1, 2, 0}, {0, 5, 5, 0}, {1, 5, 5, 0}});
        } else {
            return 3;
        }
    } else {  // max
        int n = 200000, q = 200000;
        int shape = (int)(seed % 3);
        if (shape == 0) {
            random_ops(n, q, MOD - 1, 90);
        } else if (shape == 1) {
            vector<Op> ops;
            for (int i = n - 1; i >= 1; --i) ops.push_back({0, i, i - 1, rnd(0, MOD - 1)});
            while ((int)ops.size() < q) ops.push_back({1, (int)rnd(n - 10, n - 1), (int)rnd(0, 9), 0});
            print(n, ops);
        } else {
            random_ops(n, q, MOD - 1, 10);
        }
    }
    return 0;
}
