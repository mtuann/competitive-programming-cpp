// Test generator for CSES 1130 Tree Matching (1 <= n <= 2 * 10^5; n - 1 edges "a b", vertices 1..n).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n <= 12, a random tree with shuffled labels, edges in random order and direction
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 200 000; shape by seed % 5: 0 random tree, 1 a path 1 - 2 - ... - n (depth n - 1 from 1),
//          2 a path 1 - n - (n-1) - ... - 2 (ids decrease downwards), 3 a star around vertex n,
//          4 a caterpillar (a path with one leaf on every path vertex)
// Edge cases:
//   1. n = 1 (no edge: 0)
//   2. n = 2 (1)
//   3. the path 1 - 2 - 3 (1; a one-state DP prints 2)
//   4. a star with centre 1 and 5 leaves (1)
//   5. a star with centre 6, so the root 1 is a leaf (1)
//   6. a path of 8 vertices with decreasing ids 1 - 8 - 7 - ... - 2 (4)
//   7. the CSES sample (2)
//   8. the page's worked example, 8 vertices (3)
//   9. vertex 1 with a leaf child and a child that has one leaf (2: the swap must pick the right child)
//  10. a complete binary tree on 15 vertices (7)
//  11. a root with 4 children, each with one leaf child (4: the root stays unmatched)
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

void print(int n, vector<pair<int, int>> e, bool shuffle_edges = false) {
    if (shuffle_edges) {
        shuffle(e.begin(), e.end(), rng);
        for (auto &p : e)
            if (rng() % 2) swap(p.first, p.second);
    }
    cout << n << '\n';
    for (auto [a, b] : e) cout << a << ' ' << b << '\n';
}

vector<pair<int, int>> path(const vector<int> &ids) {
    vector<pair<int, int>> e;
    for (size_t i = 1; i < ids.size(); ++i) e.push_back({ids[i - 1], ids[i]});
    return e;
}

bool edge(int c) {
    switch (c) {
        case 1: print(1, {}); return true;
        case 2: print(2, {{1, 2}}); return true;
        case 3: print(3, {{1, 2}, {2, 3}}); return true;
        case 4: print(6, {{1, 2}, {1, 3}, {1, 4}, {1, 5}, {1, 6}}); return true;
        case 5: print(6, {{6, 1}, {6, 2}, {6, 3}, {6, 4}, {6, 5}}); return true;
        case 6: print(8, path({1, 8, 7, 6, 5, 4, 3, 2})); return true;
        case 7: print(5, {{1, 2}, {1, 3}, {3, 4}, {3, 5}}); return true;
        case 8: print(8, {{1, 3}, {1, 5}, {3, 6}, {3, 7}, {5, 2}, {5, 4}, {4, 8}}); return true;
        case 9: print(4, {{1, 2}, {1, 3}, {3, 4}}); return true;
        case 10: {
            vector<pair<int, int>> e;
            for (int v = 2; v <= 15; ++v) e.push_back({v / 2, v});
            print(15, e);
            return true;
        }
        case 11: print(9, {{1, 2}, {1, 3}, {1, 4}, {1, 5}, {2, 6}, {3, 7}, {4, 8}, {5, 9}}); return true;
    }
    return false;
}

// A random tree on labels 1..n: vertex k (in a random order) gets a random earlier vertex as neighbour.
vector<pair<int, int>> random_tree(int n) {
    vector<int> lab(n);
    iota(lab.begin(), lab.end(), 1);
    shuffle(lab.begin(), lab.end(), rng);
    vector<pair<int, int>> e;
    for (int k = 1; k < n; ++k) e.push_back({lab[rnd(max(0, k - 3 - (int)rnd(0, k)), k - 1)], lab[k]});
    return e;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        int n = 200000, shape = seed % 5;
        vector<pair<int, int>> e;
        if (shape == 0) e = random_tree(n);
        if (shape == 1 || shape == 2) {
            vector<int> ids(n);
            iota(ids.begin(), ids.end(), 1);
            if (shape == 2) reverse(ids.begin() + 1, ids.end());
            e = path(ids);
        }
        if (shape == 3)
            for (int v = 1; v < n; ++v) e.push_back({n, v});
        if (shape == 4)
            for (int v = 1; v <= n / 2; ++v) {
                if (v > 1) e.push_back({v - 1, v});
                e.push_back({v, n / 2 + v});
            }
        print(n, e, shape == 0 || shape == 3);
        return 0;
    }
    int n = rnd(1, 12);
    print(n, random_tree(n), true);
    return 0;
}
