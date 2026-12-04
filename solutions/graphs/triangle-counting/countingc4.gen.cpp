// Test generator for Library Checker Counting C4's (2 <= N <= 3 * 10^5, 1 <= M <= 3 * 10^5, no loops, parallel
// edges allowed, vertices 0..N-1).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints N M, then the M edges.
//   small  2 <= N <= 6, 1 <= M <= 12 random edges, parallel edges likely; small enough for the O(M^4) brute force
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = M = 3 * 10^5 (or slightly fewer edges); shape by seed % 5:
//          0 a random simple graph;
//          1 the clique K775 (299 925 edges) on random vertices;
//          2 one 4-cycle whose four edges are each repeated 75 000 times: 75 000^3 = 4.2 * 10^14 cycles per edge;
//          3 a hub with the middle id joined to every other vertex, plus one more edge (the M cap leaves room for
//            one): the trap for ranking by id; the answers are 0;
//          4 two hubs joined to 150 000 other vertices (K_{2,150000}): 149 999 cycles through every edge
// Edge cases:
//   1. the Library Checker minimum: N = 2, M = 1
//   2. the first Library Checker sample (one 4-cycle, answers 1 1 1 0 1)
//   3. the second Library Checker sample (parallel edges, answers 2 2 2 3 3 6 6)
//   4. a single 4-cycle
//   5. K4: three 4-cycles, every edge on two of them
//   6. K5
//   7. K_{2,4}: six 4-cycles
//   8. a star: no 4-cycle
//   9. a 4-cycle with every edge tripled: 27 cycles through every copy
//  10. five parallel edges between two vertices: no 4-cycle (C4 needs four different vertices)
//  11. a triangle with doubled edges: no 4-cycle
//  12. a hub (middle id 4) joined to 0..8, which also form a path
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

void print(int n, vector<pair<int, int>> e, bool shuffle_edges = true) {
    if (shuffle_edges) {
        shuffle(e.begin(), e.end(), rng);
        for (auto &[u, v] : e)
            if (rng() % 2) swap(u, v);
    }
    string s = to_string(n) + " " + to_string(e.size()) + "\n";
    for (auto [u, v] : e) s += to_string(u) + " " + to_string(v) + "\n";
    cout << s;
}

vector<pair<int, int>> clique(const vector<int> &vs) {
    vector<pair<int, int>> e;
    for (size_t i = 0; i < vs.size(); ++i)
        for (size_t j = i + 1; j < vs.size(); ++j) e.push_back({vs[i], vs[j]});
    return e;
}

vector<pair<int, int>> times(vector<pair<int, int>> e, int k) {
    vector<pair<int, int>> r;
    for (auto p : e)
        for (int i = 0; i < k; ++i) r.push_back(p);
    return r;
}

bool edge(int c) {
    switch (c) {
        case 1: print(2, {{0, 1}}, false); return true;
        case 2: print(4, {{0, 3}, {2, 0}, {2, 1}, {2, 3}, {1, 3}}, false); return true;
        case 3: print(4, {{0, 1}, {0, 1}, {0, 1}, {0, 3}, {0, 3}, {1, 2}, {2, 3}}, false); return true;
        case 4: print(4, {{0, 1}, {1, 2}, {2, 3}, {3, 0}}); return true;
        case 5: print(4, clique({0, 1, 2, 3})); return true;
        case 6: print(5, clique({0, 1, 2, 3, 4})); return true;
        case 7: {
            vector<pair<int, int>> e;
            for (int v = 2; v < 6; ++v) e.push_back({0, v}), e.push_back({1, v});
            print(6, e);
            return true;
        }
        case 8: print(6, {{0, 1}, {0, 2}, {0, 3}, {0, 4}, {0, 5}}); return true;
        case 9: print(4, times({{0, 1}, {1, 2}, {2, 3}, {3, 0}}, 3)); return true;
        case 10: print(2, times({{0, 1}}, 5)); return true;
        case 11: print(3, times({{0, 1}, {1, 2}, {0, 2}}, 2)); return true;
        case 12: {
            vector<pair<int, int>> e;
            vector<int> path = {0, 1, 2, 3, 5, 6, 7, 8};
            for (int v : path) e.push_back({4, v});
            for (size_t i = 0; i + 1 < path.size(); ++i) e.push_back({path[i], path[i + 1]});
            print(9, e);
            return true;
        }
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        int n = 300000;
        vector<pair<int, int>> e;
        vector<int> p(n);
        for (int i = 0; i < n; ++i) p[i] = i;
        shuffle(p.begin(), p.end(), rng);
        int shape = (int)(seed % 5);
        if (shape == 0) {
            set<pair<int, int>> used;
            while ((int)used.size() < 300000) {
                int u = rnd(0, n - 1), v = rnd(0, n - 1);
                if (u == v) continue;
                if (u > v) swap(u, v);
                used.insert({u, v});
            }
            e.assign(used.begin(), used.end());
        } else if (shape == 1) {
            p.resize(775);
            e = clique(p);
        } else if (shape == 2) {
            e = times({{p[0], p[1]}, {p[1], p[2]}, {p[2], p[3]}, {p[3], p[0]}}, 75000);
        } else if (shape == 3) {
            int hub = n / 2;
            vector<int> others;
            for (int v = 0; v < n; ++v)
                if (v != hub) e.push_back({hub, v}), others.push_back(v);
            for (size_t i = 0; i + 1 < others.size() && e.size() < 300000; ++i) e.push_back({others[i], others[i + 1]});
        } else {
            int a = n / 3, b = 2 * n / 3;
            for (int v = 0; v < n && e.size() + 2 <= 300000; ++v)
                if (v != a && v != b) e.push_back({a, v}), e.push_back({b, v});
        }
        print(n, e);
        return 0;
    }
    int n = (int)rnd(2, 6);
    int m = (int)rnd(1, 12);
    vector<pair<int, int>> e;
    for (int i = 0; i < m; ++i) {
        int u = rnd(0, n - 1), v = rnd(0, n - 2);
        if (v >= u) ++v;
        e.push_back({u, v});
    }
    print(n, e, false);
}
