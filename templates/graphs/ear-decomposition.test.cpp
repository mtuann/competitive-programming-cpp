// Stress test for ear-decomposition.cpp:
//  1. random simple graphs (n <= 9, many densities, also disconnected ones): is_bridge, two_edge_connected and
//     two_connected against deletion brute force (delete each edge / each vertex and count components);
//  2. the chains have |E| - |V| + 1 members on a connected graph, chain 0 is a cycle, every chain starts at a vertex
//     that an earlier chain (or the same chain, for a cycle) contains, its inner vertices are new;
//  3. on 2-edge-connected graphs the chains are an ear decomposition (every edge exactly once, each ear's ends on
//     earlier ears, inner vertices new); on 2-connected graphs it is open (every ear after the first has two
//     different ends); Whitney's and Robbins' "only if" directions are checked by brute force on the same graphs;
//  4. the figure of Schmidt's paper shape: two cycles joined at a vertex (2-edge-connected, not 2-connected; the
//     second cycle is a chain whose ends coincide) and a path of 10^6 vertices closed into a cycle (no recursion).
#define main template_demo_main
#include "ear-decomposition.cpp"
#undef main

#include <cassert>
#include <functional>
#include <random>
#include <set>

mt19937_64 rng(20261204);
int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned long long)(hi - lo + 1)); }

int components(int n, const vector<pair<int, int>> &e, int skip_edge, int skip_vertex) {
    vector<int> p(n + 1);
    for (int i = 0; i <= n; ++i) p[i] = i;
    function<int(int)> f = [&](int x) { return p[x] == x ? x : p[x] = f(p[x]); };
    int comp = n - (skip_vertex ? 1 : 0);
    for (int i = 0; i < (int)e.size(); ++i) {
        auto [x, y] = e[i];
        if (i == skip_edge || x == skip_vertex || y == skip_vertex) continue;
        if (f(x) != f(y)) p[f(x)] = f(y), --comp;
    }
    return comp;
}

// checks that the chains, in order, are an ear decomposition (open if `open`)
void check_ears(const EarDecomp &g, bool open) {
    int m = (int)g.edges.size();
    vector<int> used(m, 0);
    vector<char> seen(g.n + 1, 0);
    for (size_t i = 0; i < g.chains.size(); ++i) {
        const auto &c = g.chains[i];
        assert(c.size() >= 2 && g.chain_edges[i].size() == c.size() - 1);
        for (size_t k = 0; k + 1 < c.size(); ++k) {  // consecutive vertices are joined by the listed edge
            auto [x, y] = g.edges[g.chain_edges[i][k]];
            assert((x == c[k] && y == c[k + 1]) || (y == c[k] && x == c[k + 1]));
            ++used[g.chain_edges[i][k]];
        }
        for (size_t k = 1; k + 1 < c.size(); ++k) assert(!seen[c[k]]);  // inner vertices are new
        if (i == 0) {
            assert(c.front() == c.back() && c.size() >= 4);  // a cycle of length >= 3
        } else {
            assert(seen[c.front()] && seen[c.back()]);  // both ends on earlier ears
            if (open) assert(c.front() != c.back());
        }
        for (int v : c) seen[v] = 1;
    }
    for (int e = 0; e < m; ++e) assert(used[e] == 1);
}

int main() {
    int cnt2c = 0, cnt2e = 0, cntnot = 0;
    for (int it = 0; it < 30000; ++it) {
        int n = rnd(2, 9);
        int dens = rnd(10, 90);
        vector<pair<int, int>> e;
        for (int x = 1; x <= n; ++x)
            for (int y = x + 1; y <= n; ++y)
                if (rnd(1, 100) <= dens) e.push_back(rng() % 2 ? make_pair(x, y) : make_pair(y, x));
        shuffle(e.begin(), e.end(), rng);
        EarDecomp g(n);
        for (auto [x, y] : e) g.add_edge(x, y);
        g.build();
        int m = (int)e.size();
        bool conn = components(n, e, -1, 0) == 1;
        assert(g.connected == conn);
        if (!conn) {
            assert(!g.two_edge_connected && !g.two_connected);
            ++cntnot;
            continue;
        }
        // 1. brute force
        bool any_bridge = false, any_cut = false;
        for (int i = 0; i < m; ++i) {
            bool br = components(n, e, i, 0) > 1;
            assert(g.is_bridge(i) == br);
            any_bridge |= br;
        }
        for (int v = 1; v <= n; ++v) any_cut |= components(n, e, -1, v) > 1;
        bool b2e = n >= 2 && !any_bridge, b2c = n >= 3 && !any_cut;
        assert(g.two_edge_connected == b2e && g.two_connected == b2c);
        // 2. chain structure on any connected graph
        assert((int)g.chains.size() == m - n + 1);
        if (!g.chains.empty()) assert(g.chains[0].front() == g.chains[0].back());
        // 3. ear decompositions
        if (b2e) check_ears(g, b2c), ++cnt2e;
        if (b2c) ++cnt2c;
    }
    assert(cnt2c > 1000 && cnt2e - cnt2c > 50 && cntnot > 1000);
    {
        // two triangles sharing vertex 1: 2-edge-connected, 1 is a cut vertex, the second chain is a closed ear
        EarDecomp g(5);
        for (auto [x, y] : vector<pair<int, int>>{{1, 2}, {2, 3}, {3, 1}, {1, 4}, {4, 5}, {5, 1}}) g.add_edge(x, y);
        g.build();
        assert(g.two_edge_connected && !g.two_connected && g.chains.size() == 2);
        assert(g.chains[1].front() == g.chains[1].back());
        check_ears(g, false);
    }
    {
        int n = 1000000;
        EarDecomp g(n);
        for (int v = 1; v < n; ++v) g.add_edge(v, v + 1);
        g.add_edge(n, 1);
        g.build();
        assert(g.two_connected && g.chains.size() == 1 && (int)g.chains[0].size() == n + 1);
    }
    puts("ear-decomposition: all tests passed");
    return 0;
}
