// Stress test: the block-cut tree template vs brute force on random small multigraphs (parallel edges,
// self-loops, several components). Brute force: a vertex is a cut vertex when deleting it increases the
// number of components; two edges share a block when no single vertex separates them. Checks that the tree is
// a forest, and the property the page uses: for a != b in one component and c not in {a, b}, the node c lies
// on the tree path from a to b exactly when deleting c disconnects a from b. Also runs a path of 10^6 vertices.
// Vertices are 1..n, as in the template.
#define main template_demo_main
#include "block-cut-tree.cpp"
#undef main

#include <cassert>
#include <random>
#include <set>

// Components of the graph without vertex skipV (-1 = none); comp[v] receives the id (-1 for skipV).
static int components(int n, const vector<pair<int, int>> &e, int skipV, vector<int> &comp) {
    vector<vector<int>> adj(n + 1);
    for (auto [a, b] : e) {
        if (a == skipV || b == skipV) continue;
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
    BlockCutTree g(n);
    for (auto [a, b] : e) g.add_edge(a, b);
    g.build();
    int m = e.size();
    vector<int> comp;
    int base = components(n, e, -1, comp);
    vector<vector<int>> without(n + 1);
    for (int x = 1; x <= n; ++x) components(n, e, x, without[x]);
    // cut vertices
    for (int v = 1; v <= n; ++v) {
        int after = components(n, e, v, without[0]);
        bool isolated = true;
        for (auto [a, b] : e)
            if ((a == v || b == v) && a != b) isolated = false;
        assert((after > base - (isolated ? 1 : 0)) == (g.is_cut[v] == 1));
    }
    // blocks: edge classes "no single vertex separates them", as vertex sets
    vector<int> cls(m, -1);
    int k = 0;
    auto same = [&](int i, int j) {
        for (int x = 1; x <= n; ++x) {
            vector<int> ends;
            for (int t : {e[i].first, e[i].second, e[j].first, e[j].second})
                if (t != x) ends.push_back(without[x][t]);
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
        assert(unique(b.begin(), b.end()) == b.end());
        have.insert(b);
    }
    assert(want == have);
    // the tree: a forest whose components are those of the graph (block nodes join their vertices)
    int N = g.nodes(), tedges = 0;
    for (int x = 1; x < N; ++x) tedges += g.tree[x].size();
    tedges /= 2;
    vector<int> par(N, -1), depth(N, -1), tcomp(N, -1);
    int tc = 0;
    for (int s = 1; s < N; ++s) {
        if (depth[s] != -1) continue;
        vector<int> q{s};
        depth[s] = 0, tcomp[s] = tc;
        for (size_t h = 0; h < q.size(); ++h)
            for (int y : g.tree[q[h]])
                if (depth[y] == -1) depth[y] = depth[q[h]] + 1, par[y] = q[h], tcomp[y] = tc, q.push_back(y);
        ++tc;
    }
    assert(tedges == (N - 1) - tc);  // acyclic
    assert(tc == base);              // block nodes are never alone, so tree components = graph components
    for (int a = 1; a <= n; ++a)
        for (int b = 1; b <= n; ++b) assert((tcomp[a] == tcomp[b]) == (comp[a] == comp[b]));
    // the path property
    for (int a = 1; a <= n; ++a)
        for (int b = a + 1; b <= n; ++b) {
            if (comp[a] != comp[b]) continue;
            vector<char> on(N, 0);
            int x = a, y = b;
            while (x != y) {
                if (depth[x] < depth[y]) swap(x, y);
                on[x] = 1, x = par[x];
            }
            on[x] = 1;
            for (int c = 1; c <= n; ++c) {
                if (c == a || c == b) continue;
                bool separates = without[c][a] != without[c][b];
                assert(separates == (on[c] == 1));
            }
        }
}

int main() {
    mt19937_64 rng(2026);
    // hand-made cases: the page's examples, a triangle, a bowtie, a path, a star, two parallel edges
    check(8, {{1, 3}, {3, 5}, {5, 1}, {3, 2}, {2, 6}, {6, 8}, {8, 2}, {5, 4}, {4, 7}});
    check(6, {{1, 2}, {2, 3}, {3, 1}, {3, 4}, {4, 5}, {5, 3}, {5, 6}});
    check(3, {{1, 2}, {2, 3}, {3, 1}});
    check(4, {{1, 2}, {2, 3}, {3, 4}});
    check(5, {{1, 2}, {1, 3}, {1, 4}, {1, 5}});
    check(3, {{1, 2}, {1, 2}, {2, 3}});
    check(1, {});
    check(2, {{1, 1}});
    {
        BlockCutTree g(6);
        for (auto [a, b] : vector<pair<int, int>>{{1, 2}, {2, 3}, {3, 1}, {3, 4}, {4, 5}, {5, 3}, {5, 6}}) g.add_edge(a, b);
        g.build();
        assert(g.blocks.size() == 3 && g.nodes() == 10);
        assert(g.is_cut[3] && g.is_cut[5] && !g.is_cut[1] && !g.is_cut[6]);
    }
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
    // a path of 10^6 vertices: n - 1 blocks, n - 2 cut vertices, a tree with 2n - 1 nodes
    {
        int n = 1000000;
        BlockCutTree g(n);
        for (int v = 1; v < n; ++v) g.add_edge(v, v + 1);
        g.build();
        assert((int)g.blocks.size() == n - 1);
        int cuts = 0;
        for (int v = 1; v <= n; ++v) cuts += g.is_cut[v];
        assert(cuts == n - 2);
        assert(g.nodes() == 2 * n);
    }
    cout << "ok\n";
    return 0;
}
