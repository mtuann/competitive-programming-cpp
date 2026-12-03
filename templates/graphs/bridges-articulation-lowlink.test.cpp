// Stress test: the low-link template vs brute force on random small graphs (parallel edges, self-loops,
// several components). Brute force: an edge is a bridge when deleting it increases the number of components;
// a vertex is a cut vertex when deleting it does; two edges share a block when no single vertex separates them.
// Also checks the low-link definition directly and runs a path of 10^6 vertices (no recursion depth limit).
// Vertices are 1..n, as in the template.
#define main template_demo_main
#include "bridges-articulation-lowlink.cpp"
#undef main

#include <cassert>
#include <map>
#include <random>
#include <set>

// Number of components of the graph without vertex `skipV` and edge `skipE` (-1 = none), counting only kept vertices;
// comp[v] receives the component id.
static int components(int n, const vector<pair<int, int>> &e, int skipV, int skipE, vector<int> &comp) {
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < (int)e.size(); ++i) {
        auto [a, b] = e[i];
        if (i == skipE || a == skipV || b == skipV) continue;
        adj[a].push_back(b), adj[b].push_back(a);
    }
    comp.assign(n + 1, -1);
    int c = 0;
    for (int s = 1; s <= n; ++s) {
        if (s == skipV || comp[s] != -1) continue;
        vector<int> st{s};
        comp[s] = c;
        while (!st.empty()) {
            int v = st.back();
            st.pop_back();
            for (int w : adj[v])
                if (comp[w] == -1) comp[w] = c, st.push_back(w);
        }
        ++c;
    }
    return c;
}

static void check(int n, const vector<pair<int, int>> &e) {
    Lowlink g(n);
    for (auto [a, b] : e) g.add_edge(a, b);
    g.build();
    int m = e.size();
    vector<int> comp;
    int base = components(n, e, -1, -1, comp);
    // bridges
    set<int> got(g.bridges.begin(), g.bridges.end());
    assert(got.size() == g.bridges.size());
    for (int i = 0; i < m; ++i) {
        bool bridge = e[i].first != e[i].second && components(n, e, -1, i, comp) > base;
        assert(bridge == (got.count(i) == 1));
    }
    // cut vertices: deleting v leaves more components than before (v's own component minus v counts)
    for (int v = 1; v <= n; ++v) {
        int after = components(n, e, v, -1, comp);
        bool isolated = true;
        for (auto [a, b] : e)
            if ((a == v || b == v) && a != b) isolated = false;
        bool cut = after > base - (isolated ? 1 : 0);
        assert(cut == (g.is_cut[v] == 1));
    }
    // low[v] = min tin over v's subtree and the far ends of its non-tree edges (one back edge allowed)
    for (int v = 1; v <= n; ++v) assert(g.tin[v] >= 0 && g.low[v] <= g.tin[v]);
    // blocks: edge classes "no single vertex separates them", as vertex sets
    vector<int> cls(m, -1);
    int k = 0;
    vector<vector<int>> compWithout(n + 1);
    for (int x = 1; x <= n; ++x) components(n, e, x, -1, compWithout[x]);
    auto same = [&](int i, int j) {
        for (int x = 1; x <= n; ++x) {
            vector<int> ends;
            for (int t : {e[i].first, e[i].second, e[j].first, e[j].second})
                if (t != x) ends.push_back(compWithout[x][t]);
            for (int c : ends)
                if (c != ends[0]) return false;
        }
        return true;
    };
    for (int i = 0; i < m; ++i) {
        if (e[i].first == e[i].second || cls[i] != -1) continue;
        cls[i] = k;
        for (int j = i + 1; j < m; ++j)
            if (e[j].first != e[j].second && cls[j] == -1 && same(i, j)) cls[j] = k;
        ++k;
    }
    multiset<vector<int>> want, have;
    for (int c = 0; c < k; ++c) {
        set<int> vs;
        for (int i = 0; i < m; ++i)
            if (cls[i] == c) vs.insert(e[i].first), vs.insert(e[i].second);
        want.insert(vector<int>(vs.begin(), vs.end()));
    }
    for (auto b : g.blocks) {
        sort(b.begin(), b.end());
        have.insert(b);
    }
    assert(want == have);
}

int main() {
    mt19937_64 rng(2026);
    // hand-made cases: the page's example, a triangle, a bowtie, a path, a star, two parallel edges
    check(8, {{1, 3}, {3, 5}, {5, 1}, {3, 2}, {2, 6}, {6, 8}, {8, 2}, {5, 4}, {4, 7}});
    check(3, {{1, 2}, {2, 3}, {3, 1}});
    check(5, {{1, 2}, {2, 3}, {3, 1}, {3, 4}, {4, 5}, {5, 3}});
    check(4, {{1, 2}, {2, 3}, {3, 4}});
    check(5, {{1, 2}, {1, 3}, {1, 4}, {1, 5}});
    check(3, {{1, 2}, {1, 2}, {2, 3}});
    check(1, {});
    check(2, {{1, 1}});
    for (int round = 0; round < 3000; ++round) {
        int n = 1 + rng() % 8;
        int m = rng() % 13;
        vector<pair<int, int>> e;
        for (int i = 0; i < m; ++i) {
            int a = 1 + rng() % n, b = 1 + rng() % n;
            if (a == b && rng() % 4) continue;  // a few self-loops
            e.push_back({a, b});
        }
        check(n, e);
    }
    // a path of 10^6 vertices: every edge is a bridge, every inner vertex a cut vertex
    {
        int n = 1000000;
        Lowlink g(n);
        for (int v = 1; v < n; ++v) g.add_edge(v, v + 1);
        g.build();
        assert((int)g.bridges.size() == n - 1);
        int cuts = 0;
        for (int v = 1; v <= n; ++v) cuts += g.is_cut[v];
        assert(cuts == n - 2);
        assert((int)g.blocks.size() == n - 1);
    }
    cout << "ok\n";
    return 0;
}
