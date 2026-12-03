// Stress test: havel_hakimi and erdos_gallai vs a brute force over every simple graph, vertices 1..n.
// Claims checked: (1) for EVERY sequence d[1..n] with n <= 6 and 0 <= d_i <= n, havel_hakimi succeeds exactly when some
// simple graph on n vertices has these degrees (all 2^(n(n-1)/2) graphs enumerated), and erdos_gallai agrees;
// (2) every returned edge list is a simple graph (no loop, no repeated pair) with exactly the degrees d;
// (3) at n = 10^5: the degrees of a random graph, a star plus one edge and a 447-clique are realised quickly,
// and the same sequences with one degree raised by 2 or set to n are judged consistently by both functions.
#define main template_demo_main
#include "havel-hakimi.cpp"
#undef main

#include <cassert>
#include <random>
#include <set>

static mt19937_64 rng(1697);
static int rnd(int lo, int hi) { return lo + static_cast<int>(rng() % static_cast<unsigned long long>(hi - lo + 1)); }

static void check_graph(const vector<int> &d, const vector<pair<int, int>> &edges) {
    int n = static_cast<int>(d.size()) - 1;
    vector<int> deg(n + 1, 0);
    set<pair<int, int>> seen;
    for (auto [u, v] : edges) {
        assert(1 <= u && u <= n && 1 <= v && v <= n && u != v);
        assert(seen.insert({min(u, v), max(u, v)}).second);
        ++deg[u], ++deg[v];
    }
    assert(deg == d);
}

int main() {
    for (int n = 1; n <= 6; ++n) {
        vector<pair<int, int>> pairs;
        for (int u = 1; u <= n; ++u)
            for (int v = u + 1; v <= n; ++v) pairs.push_back({u, v});
        set<vector<int>> graphic;
        int P = static_cast<int>(pairs.size());
        for (int mask = 0; mask < (1 << P); ++mask) {
            vector<int> deg(n + 1, 0);
            for (int i = 0; i < P; ++i)
                if (mask >> i & 1) ++deg[pairs[i].first], ++deg[pairs[i].second];
            graphic.insert(deg);
        }
        vector<int> d(n + 1, 0);
        while (true) {  // every d in [0, n]^n
            vector<pair<int, int>> edges;
            bool hh = havel_hakimi(d, edges);
            bool truth = graphic.count(d) > 0;
            assert(hh == truth);
            assert(erdos_gallai(d) == truth);
            if (hh) check_graph(d, edges);
            int i = 1;
            while (i <= n && d[i] == n) d[i++] = 0;
            if (i > n) break;
            ++d[i];
        }
    }
    int n = 100000;
    for (int shape = 0; shape < 3; ++shape) {
        vector<int> d(n + 1, 0);
        if (shape == 0)
            for (int i = 0; i < 100000; ++i) {
                int u = rnd(1, n), v = rnd(1, n);
                if (u != v) ++d[u], ++d[v];  // repeated pairs are possible: the result may be non-graphic
            }
        if (shape == 1) {
            for (int v = 2; v <= n; ++v) d[1]++, d[v]++;
            d[2]++, d[3]++;
        }
        if (shape == 2)
            for (int v = 1; v <= 447; ++v) d[v] = 446;
        vector<pair<int, int>> edges;
        bool hh = havel_hakimi(d, edges);
        assert(hh == erdos_gallai(d));
        if (shape > 0) assert(hh);
        if (hh) check_graph(d, edges);
        d[rnd(1, n)] += 2;
        assert(havel_hakimi(d, edges) == erdos_gallai(d));
        d[1] = n;
        assert(!havel_hakimi(d, edges) && !erdos_gallai(d));
    }
    cout << "havel-hakimi: all tests passed\n";
    return 0;
}
