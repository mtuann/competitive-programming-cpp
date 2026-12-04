// Test generator for CSES 2177 Strongly Connected Edges (1 <= n <= 1e5, 1 <= m <= 2e5, simple graph: no
// self-loops, no repeated edges; the graph need not be connected). Usage: ./gen <seed> [small|edge|max]
// (default small). Prints "n m" and m lines "a b".
//   small  2 <= n <= 7, 1 <= m <= min(14, n(n-1)/2) random distinct edges (often disconnected or with a
//          bridge), labels shuffled; m stays small so the brute force can try all 2^m orientations
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1e5, m = 2e5; shape by seed % 4: 0 random tree + random edges (possible w.h.p.), 1 two
//          cycles of 5e4 nodes joined by two edges + random chords inside each half (possible), 2 the same
//          joined by one edge, a bridge (IMPOSSIBLE), 3 two random halves with no edge between
//          them (disconnected, IMPOSSIBLE)
// Edge cases:
//   1. n = 2, one edge (a bridge: IMPOSSIBLE)
//   2. the sample triangle (possible)
//   3. a cycle of 6 nodes listed in random order (possible)
//   4. the bowtie 1-2-3, 3-4-5 (no bridge, possible even with the cut vertex 3)
//   5. two triangles joined by the edge 3 - 4 (a bridge: IMPOSSIBLE)
//   6. a triangle plus an isolated node 4 (disconnected, no bridge: IMPOSSIBLE)
//   7. the complete graph on 6 nodes (possible)
//   8. a 5-cycle with a pendant node 6 at node 3 (IMPOSSIBLE)
//   9. two disjoint triangles (IMPOSSIBLE)
//  10. K4 minus one edge: the 4-cycle 1-2-3-4 with the chord 1 - 3 (possible)
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <set>
#include <string>
#include <utility>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void shuffledPrint(int n, vector<pair<int, int>> e) {
    vector<int> p(n + 1);
    for (int i = 0; i <= n; ++i) p[i] = i;
    shuffle(p.begin() + 1, p.end(), rng);
    for (auto &[a, b] : e) {
        a = p[a], b = p[b];
        if (rng() % 2) swap(a, b);
    }
    shuffle(e.begin(), e.end(), rng);
    cout << n << ' ' << e.size() << '\n';
    for (auto [a, b] : e) cout << a << ' ' << b << '\n';
}

void print(int n, const vector<pair<int, int>> &e) {
    cout << n << ' ' << e.size() << '\n';
    for (auto [a, b] : e) cout << a << ' ' << b << '\n';
}

// Adds random distinct edges with both ends in [lo, hi] until e has `want` edges.
void addRandom(int lo, int hi, set<pair<int, int>> &used, vector<pair<int, int>> &e, long long want) {
    while ((long long)e.size() < want) {
        int a = rnd(lo, hi), b = rnd(lo, hi);
        if (a == b) continue;
        if (used.insert({min(a, b), max(a, b)}).second) e.push_back({a, b});
    }
}

bool edge(int k) {
    switch (k) {
        case 1: print(2, {{1, 2}}); return true;
        case 2: print(3, {{1, 2}, {1, 3}, {2, 3}}); return true;
        case 3: print(6, {{4, 5}, {1, 2}, {6, 1}, {3, 4}, {2, 3}, {5, 6}}); return true;
        case 4: print(5, {{1, 2}, {2, 3}, {3, 1}, {3, 4}, {4, 5}, {5, 3}}); return true;
        case 5: print(6, {{1, 2}, {2, 3}, {3, 1}, {3, 4}, {4, 5}, {5, 6}, {6, 4}}); return true;
        case 6: print(4, {{1, 2}, {2, 3}, {3, 1}}); return true;
        case 7: {
            vector<pair<int, int>> e;
            for (int a = 1; a <= 6; ++a)
                for (int b = a + 1; b <= 6; ++b) e.push_back({a, b});
            print(6, e);
            return true;
        }
        case 8: print(6, {{1, 2}, {2, 3}, {3, 4}, {4, 5}, {5, 1}, {3, 6}}); return true;
        case 9: print(6, {{1, 2}, {2, 3}, {3, 1}, {4, 5}, {5, 6}, {6, 4}}); return true;
        case 10: print(4, {{1, 2}, {2, 3}, {3, 4}, {4, 1}, {1, 3}}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    set<pair<int, int>> used;
    vector<pair<int, int>> e;
    if (mode != "max") {
        int n = rnd(2, 7);
        long long cap = min<long long>(14, 1LL * n * (n - 1) / 2);
        addRandom(1, n, used, e, rnd(1, cap));
        shuffledPrint(n, e);
        return 0;
    }
    int n = 100000, m = 200000, shape = seed % 4;
    if (shape == 0) {
        for (int v = 2; v <= n; ++v) {
            int p = rnd(1, v - 1);
            used.insert({p, v});
            e.push_back({p, v});
        }
        addRandom(1, n, used, e, m);
    } else if (shape == 1 || shape == 2) {
        // cycle 1..h and cycle h+1..n; shape 1 joins them by two edges (no bridge), shape 2 by one (a bridge)
        int h = n / 2;
        for (int v = 1; v <= n; ++v) {
            int w = v == h ? 1 : v == n ? h + 1 : v + 1;
            used.insert({min(v, w), max(v, w)});
            e.push_back({v, w});
        }
        e.push_back({h, n}), used.insert({h, n});
        if (shape == 1) e.push_back({1, h + 1}), used.insert({1, h + 1});
        // chords only inside each half keep the single join a bridge in shape 2
        while ((long long)e.size() < m) {
            int half = rnd(0, 1);
            int lo = half ? h + 1 : 1, hi = half ? n : h;
            int a = rnd(lo, hi), b = rnd(lo, hi);
            if (a == b) continue;
            if (used.insert({min(a, b), max(a, b)}).second) e.push_back({a, b});
        }
    } else {
        int h = n / 2;
        addRandom(1, h, used, e, m / 2);
        addRandom(h + 1, n, used, e, m);
    }
    shuffledPrint(n, e);
    return 0;
}
