// Test generator for CSES 1135 Distance Queries (1 <= n, q <= 2 * 10^5; n - 1 edges "a b"; queries "a b").
// Edges are printed in a random order with random endpoint order, so node 1 may be a leaf.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n <= 12, a random tree on random labels, q <= 12
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = q = 200 000; shape by seed % 4: 0 random deep tree, 1 a path 1 - 2 - ... - n, 2 a star around a
//          random centre, 3 a path with node 1 in the middle (two long branches under the root)
// Edge cases:
//   1. n = 1: the only query is "1 1", distance 0
//   2. n = 2: every pair, both orders
//   3. a = b, and a is the parent of b
//   4. a star around node 5: two leaves (distance 2) and a leaf with the centre
//   5. a path 8 - 7 - ... - 1: node 1 is a leaf, so the root is at one end; the two ends are 7 apart
//   6. the CSES sample
//   7. a path 9 - ... - 2 - 1 - 10 - ... - 17 with node 1 in the middle: the LCA of the two ends is the root
//   8. a caterpillar: the LCA is neither endpoint nor the root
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

void print(int n, vector<pair<int, int>> edges, const vector<pair<int, int>> &qs, bool shuffle_edges = true) {
    if (shuffle_edges) {
        shuffle(edges.begin(), edges.end(), rng);
        for (auto &[a, b] : edges)
            if (rng() & 1) swap(a, b);
    }
    cout << n << ' ' << qs.size() << '\n';
    for (auto [a, b] : edges) cout << a << ' ' << b << '\n';
    for (auto [a, b] : qs) cout << a << ' ' << b << '\n';
}

vector<pair<int, int>> path(const vector<int> &order) {  // consecutive labels in `order` are joined
    vector<pair<int, int>> e;
    for (int i = 1; i < (int)order.size(); ++i) e.push_back({order[i - 1], order[i]});
    return e;
}

bool edge(int c) {
    switch (c) {
        case 1: print(1, {}, {{1, 1}}, false); return true;
        case 2: print(2, {{1, 2}}, {{1, 1}, {1, 2}, {2, 1}, {2, 2}}, false); return true;
        case 3: print(4, {{1, 2}, {2, 3}, {3, 4}}, {{3, 3}, {2, 3}, {3, 2}, {4, 1}}, false); return true;
        case 4: print(6, {{5, 1}, {5, 2}, {5, 3}, {5, 4}, {5, 6}}, {{1, 2}, {6, 4}, {5, 3}, {1, 5}}, false); return true;
        case 5: print(8, path({8, 7, 6, 5, 4, 3, 2, 1}), {{8, 1}, {1, 8}, {7, 2}, {4, 4}}, false); return true;
        case 6: print(5, {{1, 2}, {1, 3}, {3, 4}, {3, 5}}, {{1, 3}, {2, 5}, {1, 4}}, false); return true;
        case 7:
            print(17, path({9, 8, 7, 6, 5, 4, 3, 2, 1, 10, 11, 12, 13, 14, 15, 16, 17}), {{9, 17}, {17, 9}, {2, 10}, {5, 1}},
                  false);
            return true;
        case 8:
            print(10, {{1, 2}, {2, 3}, {3, 4}, {4, 5}, {2, 6}, {3, 7}, {7, 8}, {4, 9}, {9, 10}},
                  {{6, 8}, {8, 10}, {10, 6}, {5, 7}}, false);
            return true;
    }
    return false;
}

// A random tree on labels 1..n: vertex k (in a random order) gets a random earlier neighbour; `deep` prefers recent
// ones (long paths).
vector<pair<int, int>> random_tree(int n, bool deep) {
    vector<int> lab(n);
    iota(lab.begin(), lab.end(), 1);
    shuffle(lab.begin(), lab.end(), rng);
    vector<pair<int, int>> e;
    for (int k = 1; k < n; ++k) e.push_back({lab[k], lab[deep ? rnd(max(0, k - 3), k - 1) : rnd(0, k - 1)]});
    return e;
}

vector<pair<int, int>> random_queries(int n, int q) {
    vector<pair<int, int>> qs(q);
    for (auto &[a, b] : qs) a = rnd(1, n), b = rnd(1, n);
    return qs;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        int n = 200000, q = 200000;
        int shape = seed % 4;
        vector<pair<int, int>> e;
        if (shape == 0) e = random_tree(n, true);
        if (shape == 1 || shape == 3) {
            vector<int> order(n);
            iota(order.begin(), order.end(), 1);
            if (shape == 3) rotate(order.begin(), order.begin() + n / 2, order.end()), reverse(order.begin(), order.begin() + n / 2);
            e = path(order);
        }
        if (shape == 2) {
            int c = rnd(1, n);
            for (int v = 1; v <= n; ++v)
                if (v != c) e.push_back({c, v});
        }
        print(n, e, random_queries(n, q), shape != 1);
        return 0;
    }
    int n = rnd(1, 12);
    print(n, random_tree(n, rnd(0, 1)), random_queries(n, rnd(1, 12)));
    return 0;
}
