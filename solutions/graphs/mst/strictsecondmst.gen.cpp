// Test generator for Luogu P4180 [BJWC2010] strict second-best MST (N <= 1e5, M <= 3e5, weights 0..1e9, self-loops
// possible, parallel edges not excluded, the graph is connected and a strictly heavier spanning tree always exists).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n m" and m lines "x y z".
//   small  n <= 6, m <= 11: a random spanning tree plus random extra edges (self-loops and parallels included),
//          weights 0..4 (many ties) or 0..1e9; inputs without a strict second-best tree are redrawn (checked here by
//          enumerating every spanning tree)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1e5, m = 3e5; shape by seed % 4: 0 random tree + random extras; 1 a path (deep lifting) with weights
//          up to 1e9 and extras between far vertices; 2 every tree edge 7 and every extra edge 7 except one of weight 8
//          (ties everywhere: only the strictly-below rule finds an answer); 3 a star plus self-loops and parallel edges
// Edge cases:
//   1. n = 2, parallel edges of weight 0 and 5 (answer 5)
//   2. n = 2, a self-loop of weight 0 that must be ignored, parallel edges 3 and 4 (answer 4)
//   3. the tie trap: 1-2 (1), 2-3 (2), 1-3 (2), 3-4 (3), 2-4 (5): swapping 1-3 for 2-3 keeps the weight 6; answer 7
//   4. a 4-cycle of weight-5 edges plus a chord of weight 6 (only the chord gives a strictly heavier tree: 16)
//   5. a path of five 1e9 edges and one 0 edge, plus a 1e9 chord between the ends (5e9 needs long long)
//   6. two parallel 1-2 edges of weight 3, 2-3 (1), 1-3 (7): the duplicate ties, the answer uses 1-3 (8)
//   7. a path 1..9 with weights 1..8 and the chord 1-9 of weight 8: the largest strictly smaller weight is 7 (answer 37)
//   8. weights all 0 except one extra edge of weight 1e9 between two leaves of a star
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <numeric>
#include <random>
#include <string>
#include <tuple>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
using R = tuple<int, int, long long>;

void print(int n, const vector<R> &e) {
    string out = to_string(n) + " " + to_string(e.size()) + "\n";
    for (auto [a, b, c] : e) out += to_string(a) + " " + to_string(b) + " " + to_string(c) + "\n";
    cout << out;
}

bool edge(int k) {
    const long long G = 1000000000;
    switch (k) {
        case 1: print(2, {{1, 2, 0}, {2, 1, 5}}); return true;
        case 2: print(2, {{1, 1, 0}, {1, 2, 3}, {1, 2, 4}}); return true;
        case 3: print(4, {{1, 2, 1}, {2, 3, 2}, {1, 3, 2}, {3, 4, 3}, {2, 4, 5}}); return true;
        case 4: print(4, {{1, 2, 5}, {2, 3, 5}, {3, 4, 5}, {4, 1, 5}, {1, 3, 6}}); return true;
        case 5: print(6, {{1, 2, G}, {2, 3, G}, {3, 4, 0}, {4, 5, G}, {5, 6, G}, {6, 1, G}}); return true;
        case 6: print(3, {{1, 2, 3}, {1, 2, 3}, {2, 3, 1}, {1, 3, 7}}); return true;
        case 7: {
            vector<R> e;
            for (int v = 2; v <= 9; ++v) e.emplace_back(v - 1, v, v - 1);
            e.emplace_back(1, 9, 8);
            print(9, e);
            return true;
        }
        case 8: print(5, {{1, 2, 0}, {1, 3, 0}, {1, 4, 0}, {1, 5, 0}, {4, 5, G}}); return true;
    }
    return false;
}

// Does a strictly heavier spanning tree exist? (enumeration, small m only)
bool has_strict_second(int n, const vector<R> &e) {
    int m = e.size();
    long long mn = -1, mx = -1;
    for (int mask = 0; mask < (1 << m); ++mask) {
        if (__builtin_popcount(mask) != n - 1) continue;
        vector<int> p(n + 1);
        iota(p.begin(), p.end(), 0);
        auto find = [&](int x) {
            while (p[x] != x) x = p[x];
            return x;
        };
        bool ok = true;
        long long s = 0;
        for (int i = 0; i < m && ok; ++i)
            if (mask >> i & 1) {
                auto [a, b, c] = e[i];
                int x = find(a), y = find(b);
                if (x == y) ok = false;
                else p[x] = y, s += c;
            }
        if (!ok) continue;
        if (mn == -1 || s < mn) mn = s;
        if (mx == -1 || s > mx) mx = s;
    }
    return mn != -1 && mx > mn;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed * 1000003ULL + 17);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        const int n = 100000, m = 300000;
        const long long G = 1000000000;
        int shape = seed % 4;
        vector<R> e;
        vector<int> perm(n);
        iota(perm.begin(), perm.end(), 1);
        shuffle(perm.begin(), perm.end(), rng);
        if (shape == 0) {
            for (int i = 1; i < n; ++i) e.emplace_back(perm[rnd(0, i - 1)], perm[i], rnd(0, G - 1));
            e.emplace_back(perm[0], perm[n - 1], G);  // its path has an edge below 1e9: a strict answer exists
            while ((int)e.size() < m) e.emplace_back(rnd(1, n), rnd(1, n), rnd(0, G));
        } else if (shape == 1) {
            for (int i = 1; i < n; ++i) e.emplace_back(perm[i - 1], perm[i], rnd(0, G - 1));
            e.emplace_back(perm[0], perm[n - 1], G);
            while ((int)e.size() < m) {
                int i = rnd(0, n / 10), j = rnd(n - n / 10, n - 1);
                e.emplace_back(perm[i], perm[j], rnd(0, G));
            }
        } else if (shape == 2) {
            for (int i = 1; i < n; ++i) e.emplace_back(perm[rnd(max(0, i - 3), i - 1)], perm[i], 7);
            e.emplace_back(perm[0], perm[n - 1], 8);
            while ((int)e.size() < m) e.emplace_back(rnd(1, n), rnd(1, n), 7);
        } else {
            for (int i = 1; i < n; ++i) e.emplace_back(perm[0], perm[i], rnd(0, G - 1));
            e.emplace_back(perm[1], perm[2], G);
            while ((int)e.size() < m) {
                int t = rnd(0, 2);
                if (t == 0) {
                    int v = rnd(1, n);
                    e.emplace_back(v, v, rnd(0, G));
                } else if (t == 1) {
                    int i = rnd(1, n - 1);
                    e.emplace_back(perm[i], perm[0], rnd(0, G));  // parallel to a spoke
                } else e.emplace_back(rnd(1, n), rnd(1, n), rnd(0, G));
            }
        }
        shuffle(e.begin(), e.end(), rng);
        print(n, e);
        return 0;
    }
    while (true) {
        int n = rnd(2, 6);
        int m = rnd(n, 11);
        long long W = rnd(0, 2) == 0 ? 1000000000LL : 4;
        vector<R> e;
        for (int v = 2; v <= n; ++v) e.emplace_back(rnd(1, v - 1), v, rnd(0, W));
        while ((int)e.size() < m) e.emplace_back(rnd(1, n), rnd(1, n), rnd(0, W));
        shuffle(e.begin(), e.end(), rng);
        vector<int> lab(n + 1);
        iota(lab.begin(), lab.end(), 0);
        shuffle(lab.begin() + 1, lab.end(), rng);
        for (auto &[a, b, c] : e) a = lab[a], b = lab[b];
        if (!has_strict_second(n, e)) continue;
        print(n, e);
        return 0;
    }
}
