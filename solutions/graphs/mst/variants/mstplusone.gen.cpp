// Test generator for AtCoder ABC 235 E "MST + 1" (2 <= N <= 2e5, N - 1 <= M <= 2e5, 1 <= Q <= 2e5, weights 1..1e9,
// all edge weights c_i distinct, every query weight w_i different from every c_j (queries may repeat among themselves),
// G connected, self-loops and multi-edges allowed in G and in the queries).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "N M Q", M edges "a b c", Q queries "u v w".
//   small  N <= 7, M <= 12, Q <= 8: a random spanning tree plus extras; weights drawn without repetition from 1..40
//          (or 1..1e9); query weights avoid the edge weights; one query in five is a self-loop
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = M = Q = 2e5 (M = N - 1 + extras); shape by seed % 3: 0 random tree; 1 a path (deep lifting, queries
//          between the two ends); 2 a star with parallel edges and self-loops
// Edge cases:
//   1. N = 2, a self-loop query of weight 1 (No: a loop is never in a spanning tree)
//   2. N = 2, parallel edges 5 and 9 (the MST keeps 5): query 1-2 of weight 7 (No: heavier than the tree edge 5,
//      although lighter than the parallel edge 9) and of weight 3 (Yes)
//   3. a path 1-2-3-4 with weights 10, 20, 30: query 1-4 with 25 (Yes, path max 30) and 35 (No)
//   4. weights near 1e9: path max 1e9 and a query of 999999999 (Yes)
//   5. G has a self-loop of the smallest weight and multi-edges; queries between the same pair
//   6. the query weight lies between the second and the first maximum of the path (Yes) and above all (No)
//   7. two legs 1-2-3-4 and 1-5-6-7 hanging from the root 1, heavy edges next to the root: the joint climb must
//      reach the children of the LCA (query 4-7 of weight 95: Yes because of 1-2 (100); 4-7 of weight 101: No)
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <numeric>
#include <random>
#include <set>
#include <string>
#include <tuple>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
using R = tuple<int, int, long long>;

void print(int n, const vector<R> &e, const vector<R> &q) {
    string out = to_string(n) + " " + to_string(e.size()) + " " + to_string(q.size()) + "\n";
    for (auto [a, b, c] : e) out += to_string(a) + " " + to_string(b) + " " + to_string(c) + "\n";
    for (auto [a, b, c] : q) out += to_string(a) + " " + to_string(b) + " " + to_string(c) + "\n";
    cout << out;
}

bool edge(int k) {
    const long long G = 1000000000;
    switch (k) {
        case 1: print(2, {{1, 2, 5}}, {{1, 1, 1}, {2, 2, 9}}); return true;
        case 2: print(2, {{1, 2, 5}, {2, 1, 9}}, {{1, 2, 7}, {2, 1, 3}}); return true;
        case 3: print(4, {{1, 2, 10}, {2, 3, 20}, {3, 4, 30}}, {{1, 4, 25}, {4, 1, 35}, {2, 3, 15}}); return true;
        case 4: print(3, {{1, 2, G}, {2, 3, G - 2}}, {{1, 3, G - 1}, {3, 2, G - 3}, {1, 2, 1}}); return true;
        case 5: print(3, {{2, 2, 1}, {1, 2, 4}, {1, 2, 6}, {2, 3, 8}, {3, 3, 2}}, {{1, 2, 3}, {1, 2, 5}, {3, 3, 7}, {1, 3, 9}}); return true;
        case 7: print(7, {{1, 2, 100}, {2, 3, 1}, {3, 4, 2}, {1, 5, 90}, {5, 6, 3}, {6, 7, 4}}, {{4, 7, 95}, {7, 4, 101}, {3, 6, 5}}); return true;
        case 6: print(5, {{1, 2, 3}, {2, 3, 7}, {3, 4, 5}, {4, 5, 9}, {1, 5, 100}}, {{1, 4, 6}, {1, 4, 8}, {2, 5, 10}, {5, 2, 4}}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed * 7919ULL + 3);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    bool big = (mode == "max");
    int n, m, q;
    long long W;
    if (big) n = 200000, m = 200000, q = 200000, W = 1000000000;
    else {
        n = rnd(2, 7), m = rnd(n - 1, 12), q = rnd(1, 8);
        W = rnd(0, 1) ? 40 : 1000000000;
    }
    int shape = big ? seed % 3 : 0;
    // distinct edge weights: a random sample of m values from 1..W
    set<long long> used;
    vector<long long> ws;
    while ((int)ws.size() < m) {
        long long x = rnd(1, W);
        if (used.insert(x).second) ws.push_back(x);
    }
    vector<int> perm(n);
    iota(perm.begin(), perm.end(), 1);
    shuffle(perm.begin(), perm.end(), rng);
    vector<R> e;
    for (int i = 1; i < n; ++i) {
        int par = shape == 1 ? perm[i - 1] : shape == 2 ? perm[0] : perm[rnd(0, i - 1)];
        e.emplace_back(par, perm[i], 0);
    }
    while ((int)e.size() < m) {
        int t = big && shape == 2 ? rnd(0, 2) : rnd(0, 5);
        if (t == 0) {
            int v = rnd(1, n);
            e.emplace_back(v, v, 0);
        } else if (t == 1 && !e.empty()) {
            auto [x, y, z] = e[rnd(0, e.size() - 1)];
            e.emplace_back(y, x, 0);
        } else e.emplace_back(rnd(1, n), rnd(1, n), 0);
    }
    for (int i = 0; i < m; ++i) get<2>(e[i]) = ws[i];
    shuffle(e.begin(), e.end(), rng);
    vector<R> qs;
    for (int i = 0; i < q; ++i) {
        long long w;
        do w = rnd(1, W);
        while (used.count(w));
        int u, v;
        if (rnd(0, 4) == 0) u = v = rnd(1, n);
        else if (shape == 1) u = perm[rnd(0, n / 20)], v = perm[rnd(n - n / 20 - 1, n - 1)];
        else u = rnd(1, n), v = rnd(1, n);
        qs.emplace_back(u, v, w);
    }
    print(n, e, qs);
    return 0;
}
