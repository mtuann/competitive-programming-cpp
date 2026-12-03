// Test generator for CSES 1701 Tree Isomorphism II (1 <= t <= 1000, 2 <= n <= 10^5, sum of n <= 10^5; the trees
// are NOT rooted). Usage: ./gen <seed> [small|edge|max]   (default small). Prints t, then each test: n, the n - 1
// edges of the first tree, the n - 1 edges of the second.
//   small  1..3 tests, 2 <= n <= 8; the second tree is a relabelled copy, a copy with one leaf moved, or an
//          independent random tree, so YES and NO both occur; small enough for the brute force (n! checks)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    sum of n = 10^5; shape by seed % 5: 0 one random tree and a relabelled copy (YES), 1 a path and its
//          relabelled copy (two centers, depth 5 * 10^4), 2 a random tree and the copy with one leaf moved (NO
//          unless the move keeps the shape), 3 1000 tests of n = 100 (half YES), 4 two different random halves
//          joined by the edge 1-2, against a relabelled copy
// Edge cases:
//   1. n = 2: the only tree, YES
//   2. the CSES sample (YES, YES)
//   3. a path of 5 labelled from an end against the same path labelled from the middle, YES
//   4. a path of 4 (two centers) against a star of 4 (one center), NO
//   5. two centers, halves of different shapes, B labelled so that the first center found in B matches the
//      other center of A (rooting B only at its first center gives NO), YES
//   6. same degree sequence (2 vertices of degree 3), different trees, NO
//   7. a path of 6 against a "spider" with legs 2, 2, 1 (n = 6), NO
//   8. three tests in one file reusing shapes (YES, NO, YES)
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

using Edges = vector<pair<int, int>>;
struct Test { int n; Edges a, b; };

void print(const vector<Test>& tests) {
    cout << tests.size() << '\n';
    for (auto& t : tests) {
        cout << t.n << '\n';
        for (auto [u, v] : t.a) cout << u << ' ' << v << '\n';
        for (auto [u, v] : t.b) cout << u << ' ' << v << '\n';
    }
}

Edges random_tree(int n) {
    Edges e;
    for (int i = 2; i <= n; ++i) e.push_back({rng() % 3 == 0 ? i - 1 : (int)rnd(1, i - 1), i});
    return e;
}
// random labels for all vertices; random edge order and endpoint order
Edges relabel(int n, const Edges& e) {
    vector<int> p(n + 1);
    iota(p.begin(), p.end(), 0);
    for (int i = n; i >= 2; --i) swap(p[i], p[rnd(1, i)]);
    Edges r;
    for (auto [u, v] : e) r.push_back(rng() % 2 ? make_pair(p[u], p[v]) : make_pair(p[v], p[u]));
    for (int i = (int)r.size() - 1; i > 0; --i) swap(r[i], r[rnd(0, i)]);
    return r;
}
Edges move_leaf(int n, Edges e) {
    vector<int> deg(n + 1);
    for (auto [u, v] : e) ++deg[u], ++deg[v];
    vector<int> leaves;
    for (int v = 1; v <= n; ++v)
        if (deg[v] == 1) leaves.push_back(v);
    int x = leaves[rnd(0, (int)leaves.size() - 1)];
    int y = (int)rnd(1, n - 1);
    if (y >= x) ++y;
    for (auto& [u, v] : e)
        if (u == x || v == x) u = y, v = x;
    return e;
}
Test pair_of(int n, int kind) {  // kind 0 relabelled copy, 1 moved leaf, 2 independent
    Edges a = random_tree(n);
    Edges b = kind == 0 ? a : kind == 1 && n >= 3 ? move_leaf(n, a) : random_tree(n);
    return {n, a, relabel(n, b)};
}

bool edge(int c) {
    // two centers 1 and 2; at 1 hangs a path 1-3-4, at 2 a path 2-5-6 and a leaf 7
    Edges two = {{1, 2}, {1, 3}, {3, 4}, {2, 5}, {5, 6}, {2, 7}};
    Edges twoSwapped = {{1, 2}, {1, 3}, {3, 4}, {2, 5}, {5, 6}, {1, 7}};  // the same tree: now the leaf hangs at 1
    Edges path6 = {{1, 2}, {2, 3}, {3, 4}, {4, 5}, {5, 6}};
    Edges spider = {{1, 2}, {2, 3}, {1, 4}, {4, 5}, {1, 6}};
    switch (c) {
        case 1: print({{2, {{1, 2}}, {{2, 1}}}}); return true;
        case 2: print({{3, {{1, 2}, {2, 3}}, {{1, 2}, {1, 3}}}, {3, {{1, 2}, {2, 3}}, {{1, 3}, {3, 2}}}}); return true;
        case 3: print({{5, {{1, 2}, {2, 3}, {3, 4}, {4, 5}}, {{2, 3}, {3, 1}, {1, 4}, {4, 5}}}}); return true;
        case 4: print({{4, {{1, 2}, {2, 3}, {3, 4}}, {{1, 2}, {1, 3}, {1, 4}}}}); return true;
        case 5: print({{7, two, twoSwapped}}); return true;
        case 6: print({{8, {{1, 2}, {1, 3}, {1, 4}, {4, 5}, {5, 6}, {5, 7}, {7, 8}},
                          {{1, 2}, {1, 3}, {1, 4}, {4, 5}, {4, 6}, {6, 7}, {7, 8}}}}); return true;
        case 7: print({{6, path6, spider}}); return true;
        case 8: print({{7, two, relabel(7, two)}, {6, spider, path6}, {6, path6, relabel(6, path6)}}); return true;
    }
    return false;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<Test> tests;
    if (mode == "max") {
        const int N = 100000;
        int shape = (int)(seed % 5);
        if (shape == 0) tests.push_back(pair_of(N, 0));
        else if (shape == 1) {
            Edges p;
            for (int i = 1; i < N; ++i) p.push_back({i, i + 1});
            tests.push_back({N, p, relabel(N, p)});
        } else if (shape == 2) tests.push_back(pair_of(N, 1));
        else if (shape == 3) {
            for (int i = 0; i < 1000; ++i) tests.push_back(pair_of(100, i % 2 ? 0 : (int)rnd(1, 2)));
        } else {
            // a random tree of 50000 vertices hangs at 1, a different random one at 2
            int H = N / 2;
            Edges e = {{1, 2}};
            for (int i = 3; i <= N; ++i) {
                bool left = i <= H + 1;
                int lo = left ? 3 : H + 2;
                int par = i == 3 ? 1 : i == H + 2 ? 2 : (rng() % 3 == 0 ? i - 1 : (int)rnd(lo, i - 1));
                e.push_back({par, i});
            }
            tests.push_back({N, e, relabel(N, e)});
        }
    } else {
        int t = (int)rnd(1, 3);
        for (int i = 0; i < t; ++i) tests.push_back(pair_of((int)rnd(2, 8), (int)rnd(0, 2)));
    }
    print(tests);
    return 0;
}
