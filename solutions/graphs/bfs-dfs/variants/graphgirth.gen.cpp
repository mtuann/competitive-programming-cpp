// Test generator for CSES 1707 Graph Girth (1 <= n <= 2500, 1 <= m <= 5000, no repeated edges, no self-loops;
// the graph need not be connected). Usage: ./gen <seed> [small|edge|max] (default small).
// Prints "n m" and m lines "a b".
//   small  2 <= n <= 9, 1 <= m <= min(12, n(n-1)/2) random distinct edges, labels shuffled
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 2500; shape by seed % 4: 0 m = 5000 random edges (girth 3 or 4), 1 a cycle of 1250 nodes with
//          a random tree of the other 1250 hanging off it (m = 2500, girth 1250: the early exit fires late),
//          2 a long thin random tree plus 40 edges between its first and last 50 nodes (m = 2539),
//          3 a 50 x 50 grid (m = 4900, girth 4)
// Edge cases:
//   1. n = 2, one edge (a tree: -1)
//   2. the sample (3)
//   3. a 4-cycle (4: even, the closing edge joins levels 1 and 2: 1 + 2 + 1)
//   4. a 5-cycle (5: odd, the closing edge joins two nodes of level 2)
//   5. a lollipop: path 1 - 2 - 3 - 4, then the 5-cycle 4-5-6-7-8 (5; BFS from 1 alone overestimates)
//   6. a 6-cycle with the chord 1 - 4 (4: two 4-cycles)
//   7. a forest: two stars, 7 nodes (-1)
//   8. the cycle sits in the second component: the edge 1 - 2, then the 4-cycle 3-4-5-6 (4)
//   9. a 4-cycle and a disjoint triangle, the 4-cycle listed first (3)
//  10. the 3-cube Q3 (bipartite, 8 nodes, girth 4)
//  11. the Petersen graph (girth 5)
//  12. a long cycle of 2500 nodes (2500, the largest answer)
//  13. 6 nodes, 8 edges in a fixed order (3, the triangle 1-4-5): stopping each BFS at its first non-tree edge
//      prints 4 here, because from every node of the triangle an edge to the next level is met first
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

void print(int n, const vector<pair<int, int>> &e) {
    cout << n << ' ' << e.size() << '\n';
    for (auto [a, b] : e) cout << a << ' ' << b << '\n';
}

void shuffledPrint(int n, vector<pair<int, int>> e) {
    vector<int> p(n + 1);
    for (int i = 0; i <= n; ++i) p[i] = i;
    shuffle(p.begin() + 1, p.end(), rng);
    for (auto &[a, b] : e) {
        a = p[a], b = p[b];
        if (rng() % 2) swap(a, b);
    }
    shuffle(e.begin(), e.end(), rng);
    print(n, e);
}

vector<pair<int, int>> cycle(int from, int len) {
    vector<pair<int, int>> e;
    for (int i = 0; i < len; ++i) e.push_back({from + i, from + (i + 1) % len});
    return e;
}

bool edge(int k) {
    switch (k) {
        case 1: print(2, {{1, 2}}); return true;
        case 2: print(5, {{1, 2}, {1, 3}, {2, 4}, {2, 5}, {3, 4}, {4, 5}}); return true;
        case 3: print(4, cycle(1, 4)); return true;
        case 4: print(5, cycle(1, 5)); return true;
        case 5: {
            auto e = cycle(4, 5);
            e.insert(e.begin(), {{1, 2}, {2, 3}, {3, 4}});
            print(8, e);
            return true;
        }
        case 6: {
            auto e = cycle(1, 6);
            e.push_back({1, 4});
            print(6, e);
            return true;
        }
        case 7: print(7, {{1, 2}, {1, 3}, {1, 4}, {5, 6}, {5, 7}}); return true;
        case 8: {
            auto e = cycle(3, 4);
            e.insert(e.begin(), {1, 2});
            print(6, e);
            return true;
        }
        case 9: {
            auto e = cycle(1, 4), t = cycle(5, 3);
            e.insert(e.end(), t.begin(), t.end());
            print(7, e);
            return true;
        }
        case 10: {
            vector<pair<int, int>> e;
            for (int a = 0; a < 8; ++a)
                for (int bit = 1; bit < 8; bit <<= 1)
                    if (a < (a ^ bit)) e.push_back({a + 1, (a ^ bit) + 1});
            print(8, e);
            return true;
        }
        case 11: {
            vector<pair<int, int>> e;
            for (int i = 0; i < 5; ++i) {
                e.push_back({i + 1, (i + 1) % 5 + 1});            // outer 5-cycle
                e.push_back({i + 6, (i + 2) % 5 + 6});            // inner pentagram
                e.push_back({i + 1, i + 6});                      // spokes
            }
            print(10, e);
            return true;
        }
        case 12: print(2500, cycle(1, 2500)); return true;
        case 13: print(6, {{6, 5}, {6, 3}, {4, 2}, {1, 3}, {5, 1}, {5, 4}, {2, 6}, {4, 1}}); return true;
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
    auto add = [&](int a, int b) {
        if (a != b && used.insert({min(a, b), max(a, b)}).second) e.push_back({a, b});
    };
    if (mode != "max") {
        int n = rnd(2, 9);
        long long want = rnd(1, min<long long>(12, 1LL * n * (n - 1) / 2));
        while ((long long)e.size() < want) add(rnd(1, n), rnd(1, n));
        shuffledPrint(n, e);
        return 0;
    }
    int n = 2500, m = 5000, shape = seed % 4;
    if (shape == 0) {
        while ((int)e.size() < m) add(rnd(1, n), rnd(1, n));
    } else if (shape == 1) {
        int len = 1250;  // a cycle of 1250 nodes, the other 1250 hang off it as a random tree
        for (auto [a, b] : cycle(1, len)) add(a, b);
        for (int v = len + 1; v <= n; ++v) add(rnd(1, v - 1), v);
    } else if (shape == 2) {
        for (int v = 2; v <= n; ++v) add(rnd(max(1, v - 3), v - 1), v);  // a long thin random tree
        while ((int)e.size() < n - 1 + 40) add(rnd(1, 50), rnd(n - 50, n));  // few long cycles
    } else {
        int s = 50;
        for (int r = 0; r < s; ++r)
            for (int c = 0; c < s; ++c) {
                int v = r * s + c + 1;
                if (c + 1 < s) add(v, v + 1);
                if (r + 1 < s) add(v, v + s);
            }
    }
    shuffledPrint(n, e);
    return 0;
}
