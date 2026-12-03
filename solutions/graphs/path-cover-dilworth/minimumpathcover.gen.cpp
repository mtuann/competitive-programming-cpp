// Test generator for Luogu P2764 Minimum Path Cover (DAG, 1 <= n <= 150, 1 <= m <= 6000, edges u -> v).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n m, then m edges "u v".
//   small  2 <= n <= 8, 1 <= m <= 12: edges go forward in a hidden random order of 1..n (a DAG with shuffled ids)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 150, m = 6000; shape by seed % 4: 0 random DAG, 1 a chain plus forward chords (one path), 2 complete
//          bipartite layers 1..75 -> 76..150 (75 paths), 3 three dense layers with shuffled ids
// Edge cases:
//   1. n = 2, edge 1 -> 2 (one path)
//   2. n = 2, edge 2 -> 1 (the path runs against the ids)
//   3. the 11-vertex sample of the page (3 paths)
//   4. an out-star 1 -> 2..6 (5 paths)
//   5. an in-star 2..6 -> 1 (5 paths)
//   6. the worked example 1->2, 2->5, 2->3, 4->5, 5->6: the first edge of 2 must be re-routed (2 paths)
//   7. isolated vertices: n = 6, one edge 1 -> 2 (5 paths)
//   8. a parallel edge: 1 -> 2 twice, 2 -> 3 (1 path)
//   9. the X shape 1 -> 3, 2 -> 3, 3 -> 4, 3 -> 5 (3 vertex-disjoint paths, although the order has width 2)
//  10. a transitive tournament on 8 vertices, edges listed longest first (1 path)
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <numeric>
#include <random>
#include <string>
#include <utility>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(int n, const vector<pair<int, int>> &e) {
    cout << n << ' ' << e.size() << '\n';
    for (auto [u, v] : e) cout << u << ' ' << v << '\n';
}

bool edge(int c) {
    switch (c) {
        case 1: print(2, {{1, 2}}); return true;
        case 2: print(2, {{2, 1}}); return true;
        case 3: print(11, {{1, 2}, {1, 3}, {1, 4}, {2, 5}, {3, 6}, {4, 7}, {5, 8}, {6, 9}, {7, 10}, {8, 11}, {9, 11}, {10, 11}}); return true;
        case 4: print(6, {{1, 2}, {1, 3}, {1, 4}, {1, 5}, {1, 6}}); return true;
        case 5: print(6, {{2, 1}, {3, 1}, {4, 1}, {5, 1}, {6, 1}}); return true;
        case 6: print(6, {{1, 2}, {2, 5}, {2, 3}, {4, 5}, {5, 6}}); return true;
        case 7: print(6, {{1, 2}}); return true;
        case 8: print(3, {{1, 2}, {1, 2}, {2, 3}}); return true;
        case 9: print(5, {{1, 3}, {2, 3}, {3, 4}, {3, 5}}); return true;
        case 10: {
            vector<pair<int, int>> e;
            for (int len = 7; len >= 1; --len)
                for (int u = 1; u + len <= 8; ++u) e.push_back({u, u + len});
            print(8, e);
            return true;
        }
    }
    return false;
}

// m edges forward in a hidden random order of 1..n.
vector<pair<int, int>> random_dag(int n, int m) {
    vector<int> lab(n + 1);
    iota(lab.begin(), lab.end(), 0);
    shuffle(lab.begin() + 1, lab.end(), rng);
    vector<pair<int, int>> e;
    for (int i = 0; i < m; ++i) {
        int a = rnd(1, n - 1), b = rnd(a + 1, n);
        e.push_back({lab[a], lab[b]});
    }
    return e;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        int n = 150, m = 6000, shape = seed % 4;
        vector<pair<int, int>> e;
        if (shape == 0) e = random_dag(n, m);
        if (shape == 1) {
            for (int v = 1; v < n; ++v) e.push_back({v, v + 1});
            while ((int)e.size() < m) {
                int a = rnd(1, n - 2), b = rnd(a + 2, n);
                e.push_back({a, b});
            }
        }
        if (shape == 2) {
            for (int u = 1; u <= 75; ++u)
                for (int v = 76; v <= 150; ++v) e.push_back({u, v});
            shuffle(e.begin(), e.end(), rng);
            e.resize(m);
        }
        if (shape == 3) {
            vector<int> lab(n + 1);
            iota(lab.begin(), lab.end(), 0);
            shuffle(lab.begin() + 1, lab.end(), rng);
            while ((int)e.size() < m) {  // layers 1..50, 51..100, 101..150; edges between consecutive layers
                int layer = rnd(0, 1), a = rnd(1, 50) + 50 * layer, b = rnd(1, 50) + 50 * (layer + 1);
                e.push_back({lab[a], lab[b]});
            }
        }
        print(n, e);
        return 0;
    }
    int n = rnd(2, 8), m = rnd(1, 12);
    print(n, random_dag(n, m));
    return 0;
}
