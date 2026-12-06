// Test generator for CSES 1675 Road Reparation (1 <= n <= 1e5, 1 <= m <= 2e5, two-way roads a b c, 1 <= c <= 1e9;
// the statement promises no self-loops and at most one road per pair; the generator still adds some, a harmless superset).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n m" and m lines "a b c".
//   small  n <= 7, m <= 12; a random spanning tree plus random roads (or, one time in four, random roads only, often
//          disconnected); costs 1..5 (many ties) or 1..1e9
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1e5, m = 2e5; shape by seed % 4: 0 random connected, costs up to 1e9; 1 a path of 1e9 roads plus heavier
//          extras (total ~1e14); 2 all costs equal; 3 city n isolated (IMPOSSIBLE after a full scan)
// Edge cases:
//   1. n = 1, one self-loop (answer 0)
//   2. n = 2, one road of cost 1e9
//   3. two components {1, 2} and {3, 4}: IMPOSSIBLE
//   4. a connected triangle and an isolated city 4: IMPOSSIBLE
//   5. parallel roads 1-2 of cost 9, 3, 7 and a road 2-3: the cheapest parallel road counts
//   6. a cheap self-loop 2-2 (cost 1) that must not be taken
//   7. a path of 5 roads of cost 1e9 (5e9 does not fit in int)
//   8. all six roads of K4 cost 4: any spanning tree, total 12
//   9. a cycle 1-2-3-4-5-1 whose heaviest road (listed first) must be skipped
//  10. a star center 1 with heavy spokes, and a cheap path through the leaves
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <tuple>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
using R = tuple<int, int, long long>;

void print(int n, const vector<R> &e) {
    cout << n << ' ' << e.size() << '\n';
    for (auto [a, b, c] : e) cout << a << ' ' << b << ' ' << c << '\n';
}

bool edge(int k) {
    const long long G = 1000000000;
    switch (k) {
        case 1: print(1, {{1, 1, 5}}); return true;
        case 2: print(2, {{1, 2, G}}); return true;
        case 3: print(4, {{1, 2, 3}, {3, 4, 1}}); return true;
        case 4: print(4, {{1, 2, 1}, {2, 3, 2}, {3, 1, 3}}); return true;
        case 5: print(3, {{1, 2, 9}, {1, 2, 3}, {1, 2, 7}, {2, 3, 4}}); return true;
        case 6: print(3, {{2, 2, 1}, {1, 2, 5}, {2, 3, 6}}); return true;
        case 7: print(6, {{1, 2, G}, {2, 3, G}, {3, 4, G}, {4, 5, G}, {5, 6, G}}); return true;
        case 8: print(4, {{1, 2, 4}, {1, 3, 4}, {1, 4, 4}, {2, 3, 4}, {2, 4, 4}, {3, 4, 4}}); return true;
        case 9: print(5, {{5, 1, 100}, {1, 2, 3}, {2, 3, 1}, {3, 4, 4}, {4, 5, 2}}); return true;
        case 10: print(5, {{1, 2, 50}, {1, 3, 50}, {1, 4, 50}, {1, 5, 50}, {2, 3, 1}, {3, 4, 1}, {4, 5, 1}}); return true;
    }
    return false;
}

// A random spanning tree on cities lo..hi (each city joins an earlier one of a random order).
void tree(int lo, int hi, long long maxc, vector<R> &e) {
    vector<int> order;
    for (int v = lo; v <= hi; ++v) order.push_back(v);
    shuffle(order.begin(), order.end(), rng);
    for (size_t i = 1; i < order.size(); ++i) e.emplace_back(order[rnd(0, i - 1)], order[i], rnd(1, maxc));
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<R> e;
    int n;
    const long long G = 1000000000;
    if (mode == "max") {
        n = 100000;
        const int M = 200000;
        int shape = seed % 4;
        if (shape == 0) {
            tree(1, n, G, e);
            while ((int)e.size() < M) e.emplace_back(rnd(1, n), rnd(1, n), rnd(1, G));
        } else if (shape == 1) {
            for (int v = 1; v < n; ++v) e.emplace_back(v, v + 1, G - rnd(0, 5));
            while ((int)e.size() < M) e.emplace_back(rnd(1, n), rnd(1, n), G);
        } else if (shape == 2) {
            tree(1, n, 1, e);
            while ((int)e.size() < M) e.emplace_back(rnd(1, n), rnd(1, n), 1);
        } else {
            tree(1, n - 1, G, e);
            while ((int)e.size() < M) e.emplace_back(rnd(1, n - 1), rnd(1, n - 1), rnd(1, G));
        }
        shuffle(e.begin(), e.end(), rng);
        for (auto &[a, b, c] : e)
            if (rng() % 2) swap(a, b);
    } else {
        n = rnd(1, 7);
        long long maxc = rng() % 2 ? 5 : G;
        if (rng() % 4) tree(1, n, maxc, e);
        int extra = rnd(0, 12 - (int)e.size());
        for (int i = 0; i < extra || e.empty(); ++i) e.emplace_back(rnd(1, n), rnd(1, n), rnd(1, maxc));
        shuffle(e.begin(), e.end(), rng);
    }
    print(n, e);
    return 0;
}
