// Test generator for CSES 1700 Tree Isomorphism I (1 <= t <= 1000, 2 <= n <= 10^5, sum of n <= 10^5; both trees
// rooted at 1). Usage: ./gen <seed> [small|edge|max]   (default small). Prints t, then each test: n, the n - 1 edges
// of the first tree, the n - 1 edges of the second.
//   small  1..3 tests, 2 <= n <= 7; the second tree is a relabelled copy (1 stays 1), a copy with one leaf moved,
//          or an independent random tree, so YES and NO both occur; small enough for the brute force (n! checks)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    sum of n = 10^5; shape by seed % 5: 0 one random tree and a relabelled copy (YES), 1 a path rooted at an
//          end and its relabelled copy (depth 10^5, YES), 2 a random tree and the copy with one leaf moved (NO
//          unless the move happens to keep the shape), 3 1000 tests of n = 100 (half YES), 4 a complete binary tree
//          (many equal subtrees: the dictionary stays tiny) against a relabelled copy
// Edge cases:
//   1. n = 2: the only tree, YES
//   2. the CSES sample (NO, YES)
//   3. a path of 5 rooted at an end against the same path rooted in the middle: isomorphic as unrooted trees, NO
//   4. 1-2 2-3 2-4 against 1-2 1-3 3-4: a fresh dictionary per tree gives both roots id 2 (wrong YES), NO
//   5. the worked example A against B: same shape, different labels and child order, YES
//   6. the worked example A against C: same level sizes and root degree, different shapes, NO
//   7. a star rooted at its center against the same star rooted at a leaf, NO
//   8. a deeper tree (n = 9) against a relabelled copy with shuffled edge order, YES
//   9. three tests in one file, the later ones reusing shapes of the first (YES, NO, YES)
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

// random tree on 1..n: parent of i in 1..i-1 (sometimes i - 1, so long branches appear)
Edges random_tree(int n) {
    Edges e;
    for (int i = 2; i <= n; ++i) e.push_back({rng() % 3 == 0 ? i - 1 : (int)rnd(1, i - 1), i});
    return e;
}
// random labels with 1 kept at 1; random edge order and endpoint order
Edges relabel(int n, const Edges& e) {
    vector<int> p(n + 1);
    iota(p.begin(), p.end(), 0);
    for (int i = n; i >= 3; --i) swap(p[i], p[rnd(2, i)]);
    Edges r;
    for (auto [u, v] : e) r.push_back(rng() % 2 ? make_pair(p[u], p[v]) : make_pair(p[v], p[u]));
    for (int i = (int)r.size() - 1; i > 0; --i) swap(r[i], r[rnd(0, i)]);
    return r;
}
// move one leaf (not vertex 1) under another vertex: usually a different rooted shape
Edges move_leaf(int n, Edges e) {
    vector<int> deg(n + 1);
    for (auto [u, v] : e) ++deg[u], ++deg[v];
    vector<int> leaves;
    for (int v = 2; v <= n; ++v)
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
    Edges A = {{1, 2}, {1, 3}, {1, 4}, {2, 5}, {2, 6}, {4, 7}};  // the worked example
    Edges B = {{1, 2}, {1, 3}, {1, 4}, {2, 5}, {3, 6}, {3, 7}};
    Edges C = {{1, 2}, {1, 3}, {1, 4}, {2, 5}, {3, 6}, {4, 7}};
    switch (c) {
        case 1: print({{2, {{1, 2}}, {{2, 1}}}}); return true;
        case 2: print({{3, {{1, 2}, {2, 3}}, {{1, 2}, {1, 3}}}, {3, {{1, 2}, {2, 3}}, {{1, 3}, {3, 2}}}}); return true;
        case 3: print({{5, {{1, 2}, {2, 3}, {3, 4}, {4, 5}}, {{2, 3}, {3, 1}, {1, 4}, {4, 5}}}}); return true;
        case 4: print({{4, {{1, 2}, {2, 3}, {2, 4}}, {{1, 2}, {1, 3}, {3, 4}}}}); return true;
        case 5: print({{7, A, B}}); return true;
        case 6: print({{7, A, C}}); return true;
        case 7: print({{5, {{1, 2}, {1, 3}, {1, 4}, {1, 5}}, {{2, 1}, {2, 3}, {2, 4}, {2, 5}}}}); return true;
        case 8: {
            Edges d = {{1, 2}, {1, 3}, {2, 4}, {2, 5}, {3, 6}, {6, 7}, {6, 8}, {5, 9}};
            print({{9, d, relabel(9, d)}});
            return true;
        }
        case 9: print({{7, A, B}, {7, C, A}, {7, C, relabel(7, C)}}); return true;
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
            Edges e;
            for (int i = 2; i <= N; ++i) e.push_back({i / 2, i});
            tests.push_back({N, e, relabel(N, e)});
        }
    } else {
        int t = (int)rnd(1, 3);
        for (int i = 0; i < t; ++i) tests.push_back(pair_of((int)rnd(2, 7), (int)rnd(0, 2)));
    }
    print(tests);
    return 0;
}
