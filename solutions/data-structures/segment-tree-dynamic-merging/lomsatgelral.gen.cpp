// Test generator for CF 600E Lomsat gelral (1 <= n <= 1e5, 1 <= c_i <= n, a tree rooted at 1).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, c_1 .. c_n, then n - 1 edges "x y".
//   small  n <= 10; colours in 1..3 (many ties) or 1..n; random tree, edges in random order and direction
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1e5; shape by seed % 3: 0 random tree, random colours; 1 a path 1-2-...-n (deep merges, a recursive DFS
//          would be 1e5 deep), colours 1..n all distinct (every colour dominates: sums up to n(n+1)/2 = 5e9);
//          2 a star with 2 colours (many leaves merged into the root)
// Edge cases:
//   1. n = 1
//   2. the first sample of the statement (n = 4)
//   3. the second sample of the statement (n = 15)
//   4. a path where all colours are distinct: every subtree's answer is the sum of its colours (ties everywhere)
//   5. a star, all leaves the same colour, the root another
//   6. colour n on a deep leaf (the largest leaf of the value tree)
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

void print(const vector<int> &c, vector<pair<int, int>> e, bool shuffle_edges) {
    if (shuffle_edges) {
        shuffle(e.begin(), e.end(), rng);
        for (auto &[x, y] : e)
            if (rnd(0, 1)) swap(x, y);
    }
    cout << c.size() << '\n';
    for (size_t i = 0; i < c.size(); ++i) cout << c[i] << (i + 1 < c.size() ? ' ' : '\n');
    for (auto [x, y] : e) cout << x << ' ' << y << '\n';
}

bool edge(int k) {
    switch (k) {
        case 1: print({1}, {}, false); return true;
        case 2: print({1, 2, 3, 4}, {{1, 2}, {2, 3}, {2, 4}}, false); return true;
        case 3:
            print({1, 2, 3, 1, 2, 3, 3, 1, 1, 3, 2, 2, 1, 2, 3},
                  {{1, 2}, {1, 3}, {1, 4}, {1, 14}, {1, 15}, {2, 5}, {2, 6}, {2, 7}, {3, 8}, {3, 9}, {3, 10}, {4, 11}, {4, 12}, {4, 13}},
                  false);
            return true;
        case 4: print({3, 1, 4, 2, 5}, {{1, 2}, {2, 3}, {3, 4}, {4, 5}}, false); return true;
        case 5: print({1, 2, 2, 2, 2, 2}, {{1, 2}, {1, 3}, {1, 4}, {1, 5}, {1, 6}}, false); return true;
        case 6: print({1, 1, 2, 7, 7, 3, 7}, {{1, 2}, {2, 3}, {3, 4}, {4, 5}, {1, 6}, {6, 7}}, false); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    int n;
    vector<int> c;
    vector<pair<int, int>> e;
    if (mode == "max") {
        n = 100000;
        int shape = seed % 3;
        for (int v = 1; v <= n; ++v) {
            if (shape == 1) c.push_back(v);
            else if (shape == 2) c.push_back((int)rnd(1, 2));
            else c.push_back((int)rnd(1, n));
        }
        for (int v = 2; v <= n; ++v) {
            int p = shape == 1 ? v - 1 : shape == 2 ? 1 : (int)rnd(1, v - 1);
            e.push_back({p, v});
        }
        print(c, e, shape == 0);
        return 0;
    }
    n = (int)rnd(1, 10);
    int k = rnd(0, 1) ? min(3, n) : n;
    for (int v = 1; v <= n; ++v) c.push_back((int)rnd(1, k));
    // random labels 2..n, vertex 1 stays the root
    vector<int> lab(n + 1);
    iota(lab.begin(), lab.end(), 0);
    shuffle(lab.begin() + 2, lab.end(), rng);
    for (int v = 2; v <= n; ++v) e.push_back({lab[(int)rnd(1, v - 1)], lab[v]});
    print(c, e, true);
    return 0;
}
