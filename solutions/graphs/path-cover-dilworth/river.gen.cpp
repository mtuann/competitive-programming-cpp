// Test generator for Luogu P4298 [CTSC2008] River (DAG, n <= 100, m <= 1000, edges u -> v).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n m, then m edges "u v".
//   small  1 <= n <= 10, 0 <= m <= 14: edges go forward in a hidden random order of 1..n (shuffled ids)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 100, m = 1000; shape by seed % 4: 0 random DAG, 1 a chain plus chords (K = 1), 2 two layers
//          1..50 -> 51..100 (K = 50), 3 ten layers of 10 with shuffled ids
// Edge cases:
//   1. n = 1, m = 0
//   2. the sample (K = 2, junction 2 in no maximum antichain)
//   3. a chain 1 -> 2 -> 3 -> 4 -> 5 (K = 1, every junction possible)
//   4. n = 5, m = 0 (K = 5)
//   5. a diamond 1 -> 2, 1 -> 3, 2 -> 4, 3 -> 4 (K = 2, only 2 and 3 possible)
//   6. the X shape 1 -> 3, 2 -> 3, 3 -> 4, 3 -> 5 (K = 2, 3 impossible)
//   7. 1 -> 2 -> 3 and 4: 1 and 3 have no edge but are comparable (K = 2, not 3)
//   8. a parallel edge 1 -> 2 twice and an isolated 3 (K = 2)
//   9. complete bipartite 1..3 -> 4..6 (K = 3)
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
        case 1: print(1, {}); return true;
        case 2: print(4, {{1, 2}, {3, 4}, {3, 2}, {4, 2}}); return true;
        case 3: print(5, {{1, 2}, {2, 3}, {3, 4}, {4, 5}}); return true;
        case 4: print(5, {}); return true;
        case 5: print(4, {{1, 2}, {1, 3}, {2, 4}, {3, 4}}); return true;
        case 6: print(5, {{1, 3}, {2, 3}, {3, 4}, {3, 5}}); return true;
        case 7: print(4, {{1, 2}, {2, 3}}); return true;
        case 8: print(3, {{1, 2}, {1, 2}}); return true;
        case 9: {
            vector<pair<int, int>> e;
            for (int u = 1; u <= 3; ++u)
                for (int v = 4; v <= 6; ++v) e.push_back({u, v});
            print(6, e);
            return true;
        }
    }
    return false;
}

vector<int> shuffled_labels(int n) {
    vector<int> lab(n + 1);
    iota(lab.begin(), lab.end(), 0);
    shuffle(lab.begin() + 1, lab.end(), rng);
    return lab;
}

vector<pair<int, int>> random_dag(int n, int m) {
    vector<int> lab = shuffled_labels(n);
    vector<pair<int, int>> e;
    for (int i = 0; i < m && n >= 2; ++i) {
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
        int n = 100, m = 1000, shape = seed % 4;
        vector<pair<int, int>> e;
        if (shape == 0) e = random_dag(n, m);
        if (shape == 1) {
            for (int v = 1; v < n; ++v) e.push_back({v, v + 1});
            while ((int)e.size() < m) {
                int a = rnd(1, n - 2), b = rnd(a + 2, n);
                e.push_back({a, b});
            }
        }
        if (shape == 2)
            while ((int)e.size() < m) e.push_back({(int)rnd(1, 50), (int)rnd(51, 100)});
        if (shape == 3) {
            vector<int> lab = shuffled_labels(n);
            while ((int)e.size() < m) {
                int layer = rnd(0, 8), a = rnd(1, 10) + 10 * layer, b = rnd(1, 10) + 10 * (layer + 1);
                e.push_back({lab[a], lab[b]});
            }
        }
        print(n, e);
        return 0;
    }
    int n = rnd(1, 10), m = rnd(0, 14);
    print(n, random_dag(n, m));
    return 0;
}
