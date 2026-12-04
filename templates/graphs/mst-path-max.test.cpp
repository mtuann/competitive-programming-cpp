// Stress test: MstChecks vs a brute force over every subset of n - 1 edges (small connected multigraphs with
// self-loops, parallel edges, many ties, negative and zero weights). Vertices are 1..n, as in the template.
// Checks: total = the minimum spanning-tree weight; the chosen edges form a spanning tree; best_with(i) = the cheapest
// spanning tree containing edge i; second_best_strict() = the cheapest tree strictly heavier than the MST (or NONE);
// classify() = none / some / every exactly as the set of all MSTs says; path_max2(u, v) for every pair = the largest
// and the largest strictly smaller weight on the tree path, found by walking the tree. Then a 2e5 path and a 2e5 star
// (deep and shallow lifting) against direct answers.
#define main template_demo_main
#include "mst-path-max.cpp"
#undef main

#include <cassert>
#include <functional>
#include <random>

static mt19937_64 rng(20261204);
static long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

static bool is_tree(int n, const vector<Edge> &e, int mask) {
    vector<int> p(n + 1);
    iota(p.begin(), p.end(), 0);
    function<int(int)> f = [&](int x) { return p[x] == x ? x : p[x] = f(p[x]); };
    for (int i = 0; i < (int)e.size(); ++i)
        if (mask >> i & 1) {
            int a = f(e[i].u), b = f(e[i].v);
            if (a == b) return false;
            p[a] = b;
        }
    return true;
}

static void check_small(int n, const vector<Edge> &e) {
    int m = e.size();
    vector<long long> wt;
    vector<int> masks;
    for (int mask = 0; mask < (1 << m); ++mask) {
        if (__builtin_popcount(mask) != n - 1 || !is_tree(n, e, mask)) continue;
        long long s = 0;
        for (int i = 0; i < m; ++i)
            if (mask >> i & 1) s += e[i].w;
        masks.push_back(mask);
        wt.push_back(s);
    }
    MstChecks g(n, e);
    if (masks.empty()) {
        assert(!g.connected);
        return;
    }
    assert(g.connected);
    long long best = *min_element(wt.begin(), wt.end());
    assert(g.total == best);
    int tmask = 0;
    for (int i = 0; i < m; ++i)
        if (g.in_tree[i]) tmask |= 1 << i;
    assert(__builtin_popcount(tmask) == n - 1 && is_tree(n, e, tmask));
    long long second = NONE;
    for (long long s : wt)
        if (s > best && (second == NONE || s < second)) second = s;
    assert(g.second_best_strict() == second);
    vector<int> cls = g.classify();
    for (int i = 0; i < m; ++i) {
        long long bw = NONE;
        bool some = false, every = true;
        for (size_t t = 0; t < masks.size(); ++t) {
            bool has = masks[t] >> i & 1;
            if (has && (bw == NONE || wt[t] < bw)) bw = wt[t];
            if (wt[t] == best) {
                if (has) some = true;
                else every = false;
            }
        }
        assert(g.best_with(i) == bw);
        int want = !some ? 0 : (every ? 2 : 1);
        assert(cls[i] == want);
    }
    // path_max2 against a walk on the tree
    vector<vector<pair<int, long long>>> adj(n + 1);
    for (int i = 0; i < m; ++i)
        if (g.in_tree[i]) adj[e[i].u].push_back({e[i].v, e[i].w}), adj[e[i].v].push_back({e[i].u, e[i].w});
    for (int s = 1; s <= n; ++s) {
        vector<vector<long long>> path(n + 1);
        vector<char> seen(n + 1, 0);
        vector<int> st = {s};
        seen[s] = 1;
        while (!st.empty()) {
            int x = st.back();
            st.pop_back();
            for (auto [y, w] : adj[x])
                if (!seen[y]) {
                    seen[y] = 1;
                    path[y] = path[x];
                    path[y].push_back(w);
                    st.push_back(y);
                }
        }
        for (int t = 1; t <= n; ++t) {
            long long a = NONE, b = NONE;
            for (long long w : path[t]) a = max(a, w);
            for (long long w : path[t])
                if (w < a) b = max(b, w);
            auto got = g.path_max2(s, t);
            assert(got.first == a && got.second == b);
        }
    }
}

int main() {
    // the sample of Luogu P4180 (the page's worked example)
    {
        vector<Edge> e = {{1, 2, 1}, {1, 3, 2}, {2, 4, 3}, {3, 5, 4}, {3, 4, 3}, {4, 5, 6}};
        MstChecks g(5, e);
        assert(g.total == 10 && g.second_best_strict() == 11);
        vector<int> c = g.classify();
        assert((c == vector<int>{2, 2, 1, 2, 1, 0}));
        check_small(5, e);
    }
    for (int it = 0; it < 6000; ++it) {
        int n = rnd(1, 6);
        int m = rnd(max(0, n - 1), 9);
        long long W = rnd(0, 3) == 0 ? 1000000000LL : rnd(1, 4);
        long long lo = rnd(0, 4) == 0 ? -W : 0;
        vector<Edge> e;
        if (rnd(0, 4) != 0)  // usually connected: a random tree first
            for (int v = 2; v <= n && (int)e.size() < m; ++v) e.push_back({(int)rnd(1, v - 1), v, rnd(lo, W)});
        while ((int)e.size() < m) e.push_back({(int)rnd(1, n), (int)rnd(1, n), rnd(lo, W)});
        shuffle(e.begin(), e.end(), rng);
        for (Edge &x : e)
            if (rng() & 1) swap(x.u, x.v);
        check_small(n, e);
    }
    // large: a path 1-2-...-n with weights i, plus the edge 1-n of weight n - 1 (ties the heaviest path edge)
    {
        int n = 200000;
        vector<Edge> e;
        for (int v = 2; v <= n; ++v) e.push_back({v - 1, v, (long long)(v - 1)});
        e.push_back({1, n, (long long)(n - 1)});
        MstChecks g(n, e);
        assert(g.total == (long long)n * (n - 1) / 2);
        auto pm = g.path_max2(1, n);
        assert(pm.first == n - 1 && pm.second == n - 2);
        assert(g.second_best_strict() == g.total + (n - 1) - (n - 2));
        vector<int> c = g.classify();
        for (int i = 0; i + 2 < n; ++i) assert(c[i] == 2);
        assert(c[n - 2] == 1 && c[n - 1] == 1);
    }
    // large star with an extra edge between two leaves: path of length 2 through the root
    {
        int n = 200000;
        vector<Edge> e;
        for (int v = 2; v <= n; ++v) e.push_back({1, v, (long long)1000000000 - v});
        e.push_back({n, n - 1, 1000000000});
        MstChecks g(n, e);
        auto pm = g.path_max2(n, n - 1);
        assert(pm.first == 1000000000 - (n - 1) && pm.second == 1000000000 - n);
        assert(g.best_with(n - 1) == g.total + 1000000000 - (1000000000 - (n - 1)));
    }
    cout << "mst-path-max: all tests passed\n";
    return 0;
}
