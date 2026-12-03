// Stress test: KruskalReconstructionTree vs brute force on random multigraphs (loops, parallel edges, equal and
// negative weights): bottleneck(u, v) = the smallest x such that u and v are connected by edges of weight <= x
// (BFS per candidate x), and the leaves under climb(v, x) = the vertices reachable from v by edges <= x.
// Also checks the structure: cnt = n + (n - components), vals non-decreasing upwards, leaf intervals.
#define main template_demo_main
#include "kruskal-reconstruction-tree.cpp"
#undef main

#include <cassert>
#include <random>
#include <set>

static vector<int> reach(int n, const vector<array<long long, 3>>& e, int s, long long x) {
    vector<vector<int>> g(n + 1);
    for (auto& [u, v, w] : e)
        if (w <= x) g[u].push_back((int)v), g[v].push_back((int)u);
    vector<int> seen(n + 1, 0), st = {s};
    seen[s] = 1;
    while (!st.empty()) {
        int u = st.back();
        st.pop_back();
        for (int v : g[u])
            if (!seen[v]) seen[v] = 1, st.push_back(v);
    }
    vector<int> out;
    for (int v = 1; v <= n; ++v)
        if (seen[v]) out.push_back(v);
    return out;
}

int main() {
    mt19937_64 rng(77);
    template_demo_main();
    {  // n = 1, no edges
        KruskalReconstructionTree t;
        t.build(1, {});
        assert(t.cnt == 1 && t.lca(1, 1) == 1 && t.bottleneck(1, 1) == 0 && t.climb(1, -5) == 1);
    }
    for (int round = 0; round < 3000; ++round) {
        int n = 1 + (int)(rng() % 9), m = (int)(rng() % 14);
        vector<array<long long, 3>> e(m);
        for (auto& x : e) x = {1 + (long long)(rng() % n), 1 + (long long)(rng() % n), (long long)(rng() % 9) - 3};
        KruskalReconstructionTree t;
        t.build(n, e);
        // structure
        set<int> roots;
        for (int v = 1; v <= n; ++v) roots.insert((int)reach(n, e, v, 100)[0]);
        assert(t.cnt == n + (n - (int)roots.size()));
        for (int v = n + 1; v <= t.cnt; ++v)
            if (t.par[v]) assert(t.val[t.par[v]] >= t.val[v]);
        for (int v = 1; v <= t.cnt; ++v) {
            set<int> got;
            for (int p = t.lo[v]; p < t.lo[v] + t.leaves[v]; ++p) got.insert(t.ord[p]);
            assert((int)got.size() == t.leaves[v]);
            for (int leaf : got) {  // every leaf in the interval has v as an ancestor
                int a = leaf;
                while (a != v && a != 0) a = t.par[a];
                assert(a == v);
            }
        }
        set<long long> xs = {-100, 100};
        for (auto& x : e) xs.insert(x[2]);
        for (int u = 1; u <= n; ++u)
            for (int v = 1; v <= n; ++v) {
                long long want = -1;  // smallest candidate x that connects them (-100 = "no edge needed")
                bool found = false;
                for (long long x : xs) {
                    auto r = reach(n, e, u, x);
                    if (binary_search(r.begin(), r.end(), v)) { want = x; found = true; break; }
                }
                if (u == v) assert(t.lca(u, v) == u && t.bottleneck(u, v) == 0);
                else if (!found || want == 100) assert(t.lca(u, v) == 0);
                else assert(t.lca(u, v) != 0 && t.bottleneck(u, v) == want);
            }
        for (int v = 1; v <= n; ++v)
            for (long long x = -4; x <= 6; ++x) {
                int w = t.climb(v, x);
                vector<int> got(t.ord.begin() + t.lo[w], t.ord.begin() + t.lo[w] + t.leaves[w]);
                sort(got.begin(), got.end());
                assert(got == reach(n, e, v, x));
            }
    }
    {  // a path of 2e5 vertices, weights increasing: depth n - 1, bottleneck(1, v) = v - 1
        int n = 200000;
        vector<array<long long, 3>> e;
        for (int i = 1; i < n; ++i) e.push_back({i, i + 1, i});
        KruskalReconstructionTree t;
        t.build(n, e);
        for (int k = 0; k < 1000; ++k) {
            int v = 1 + (int)(rng() % n);
            assert(t.bottleneck(1, v) == (v == 1 ? 0 : v - 1));
            assert(t.leaves[t.climb(1, v)] == min(n, v + 1));
        }
    }
    cout << "kruskal-reconstruction-tree: all tests passed\n";
    return 0;
}
