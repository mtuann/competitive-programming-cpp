// Test generator for Library Checker Enumerate Triangles (1 <= N <= 10^5, 1 <= M <= 10^5, 0 <= x_i < 998244353,
// simple graph, vertices 0..N-1).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints N M, then x_0 .. x_{N-1}, then the M edges.
//   small  3 <= N <= 8, a random simple graph of random density (at least one edge); x small or close to the modulus
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = M = 10^5 (shape 1: M = 99681); shape by seed % 4:
//          0 a random simple graph;
//          1 the clique K447 on random vertices (C(447,3) = 14 786 015 triangles), the other vertices isolated;
//          2 a hub with the middle id N/2 joined to every other vertex, plus one more edge: orienting by id instead
//            of by degree costs about (N/2)^2 = 2.5 * 10^9 steps here;
//          3 the same hub joined to the 49 999 other even vertices, which form a path: 49 998 triangles, all through
//            the hub
// Edge cases:
//   1. the Library Checker minimum: N = 2, M = 1 (no triangle, prints 0)
//   2. the Library Checker sample (36)
//   3. one triangle with every x = 998244352: the product needs a reduction after each multiplication
//   4. K4 with x = 1 2 3 4: four triangles
//   5. one triangle on vertices 0 1 2: forgetting the 0-based -> 1-based conversion loses vertex 0
//   6. a star with center 0: no triangle
//   7. a fan: hub 4 (a middle id) joined to all of 0..8, which also form a path: 7 triangles
//   8. K6 with every x = 998244352: 20 triangles
//   9. K5 with every x = 0
//  10. two disjoint triangles, the second on the last vertices (N - 3 .. N - 1), and isolated vertices
//  11. a path: no triangle
//  12. a bowtie: two triangles sharing vertex 2
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <set>
#include <string>
#include <utility>
#include <vector>
using namespace std;

const long long MOD = 998244353;
mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(int n, const vector<long long> &x, vector<pair<int, int>> e, bool shuffle_edges = true) {
    if (shuffle_edges) {
        shuffle(e.begin(), e.end(), rng);
        for (auto &[u, v] : e)
            if (rng() % 2) swap(u, v);
    }
    string s = to_string(n) + " " + to_string(e.size()) + "\n";
    for (int i = 0; i < n; ++i) s += to_string(x[i]) + (i + 1 < n ? " " : "\n");
    for (auto [u, v] : e) s += to_string(u) + " " + to_string(v) + "\n";
    cout << s;
}

vector<pair<int, int>> clique(const vector<int> &vs) {
    vector<pair<int, int>> e;
    for (size_t i = 0; i < vs.size(); ++i)
        for (size_t j = i + 1; j < vs.size(); ++j) e.push_back({vs[i], vs[j]});
    return e;
}

bool edge(int c) {
    const long long B = MOD - 1;
    switch (c) {
        case 1: print(2, {1, 2}, {{0, 1}}, false); return true;
        case 2: print(4, {1, 2, 3, 4}, {{0, 3}, {2, 0}, {2, 1}, {2, 3}, {1, 3}}, false); return true;
        case 3: print(3, {B, B, B}, {{0, 1}, {1, 2}, {0, 2}}); return true;
        case 4: print(4, {1, 2, 3, 4}, clique({0, 1, 2, 3})); return true;
        case 5: print(3, {5, 6, 7}, {{0, 1}, {1, 2}, {2, 0}}); return true;
        case 6: print(6, {3, 1, 4, 1, 5, 9}, {{0, 1}, {0, 2}, {0, 3}, {0, 4}, {0, 5}}); return true;
        case 7: {
            vector<pair<int, int>> e;
            vector<int> path = {0, 1, 2, 3, 5, 6, 7, 8};
            for (int v : path) e.push_back({4, v});
            for (size_t i = 0; i + 1 < path.size(); ++i) e.push_back({path[i], path[i + 1]});
            print(9, {2, 7, 1, 8, 2, 8, 1, 8, 2}, e);
            return true;
        }
        case 8: print(6, vector<long long>(6, B), clique({0, 1, 2, 3, 4, 5})); return true;
        case 9: print(5, vector<long long>(5, 0), clique({0, 1, 2, 3, 4})); return true;
        case 10: print(9, {1, 2, 3, 4, 5, 6, 7, 8, 9}, {{0, 1}, {1, 2}, {0, 2}, {6, 7}, {7, 8}, {6, 8}}); return true;
        case 11: print(5, {1, 1, 1, 1, 1}, {{0, 1}, {1, 2}, {2, 3}, {3, 4}}); return true;
        case 12: print(5, {1, 2, 3, 4, 5}, {{0, 1}, {1, 2}, {0, 2}, {2, 3}, {3, 4}, {2, 4}}); return true;
    }
    return false;
}

vector<long long> random_x(int n, bool big) {
    vector<long long> x(n);
    for (auto &v : x) v = big ? rnd(MOD - 1000, MOD - 1) : rnd(0, 9);
    return x;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        int n = 100000;
        vector<long long> x(n);
        for (auto &v : x) v = rnd(0, MOD - 1);
        vector<pair<int, int>> e;
        int shape = (int)(seed % 4);
        if (shape == 0) {
            set<pair<int, int>> used;
            while ((int)used.size() < 100000) {
                int u = rnd(0, n - 1), v = rnd(0, n - 1);
                if (u == v) continue;
                if (u > v) swap(u, v);
                used.insert({u, v});
            }
            e.assign(used.begin(), used.end());
        } else if (shape == 1) {
            vector<int> p(n);
            for (int i = 0; i < n; ++i) p[i] = i;
            shuffle(p.begin(), p.end(), rng);
            p.resize(447);
            e = clique(p);
        } else if (shape == 2) {
            int hub = n / 2;
            for (int v = 0; v < n; ++v)
                if (v != hub) e.push_back({hub, v});
            e.push_back({0, n - 1});
        } else {
            int hub = n / 2;
            vector<int> path;
            for (int v = 0; v < n && (int)path.size() < 50000; v += 2)
                if (v != hub) path.push_back(v);
            for (int v : path) e.push_back({hub, v});
            for (size_t i = 0; i + 1 < path.size(); ++i) e.push_back({path[i], path[i + 1]});
        }
        print(n, x, e);
        return 0;
    }
    int n = (int)rnd(3, 8);
    int p = (int)rnd(10, 100);
    vector<pair<int, int>> e;
    for (int u = 0; u < n; ++u)
        for (int v = u + 1; v < n; ++v)
            if (rnd(1, 100) <= p) e.push_back({u, v});
    if (e.empty()) e.push_back({0, n - 1});
    print(n, random_x(n, seed % 2 == 0), e);
}
