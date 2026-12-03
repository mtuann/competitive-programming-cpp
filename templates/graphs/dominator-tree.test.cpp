// Stress test: DominatorTree::build (Lengauer-Tarjan) and dominators_chk (Cooper-Harvey-Kennedy) vs a brute force.
// Claims checked: (1) on 3000 random directed graphs with n <= 9 (multi-edges, loops, unreachable vertices, any root)
// both return exactly the brute force's idom: for every d != r, delete d and search from r; the vertices that become
// unreachable are the ones d dominates, and idom(v) is the strict dominator of v with the most dominators itself;
// (2) order[] lists the reachable vertices with every vertex after its idom; (3) large shapes (a path of 2 * 10^5
// vertices for the DFS / eval depth, a random graph, a "ladder" where every idom is the root) agree between the
// two algorithms.
#define main template_demo_main
#include "dominator-tree.cpp"
#undef main

#include <cassert>
#include <random>

static mt19937_64 rng(2026);
static int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned long long)(hi - lo + 1)); }

static vector<int> brute(int n, const vector<pair<int, int>> &e, int r) {
    auto reach = [&](int banned) {
        vector<vector<int>> g(n + 1);
        for (auto [u, v] : e) g[u].push_back(v);
        vector<char> vis(n + 1, 0);
        vector<int> q;
        if (r != banned) vis[r] = 1, q.push_back(r);
        for (size_t i = 0; i < q.size(); ++i)
            for (int w : g[q[i]])
                if (w != banned && !vis[w]) vis[w] = 1, q.push_back(w);
        return vis;
    };
    vector<char> all = reach(0);
    vector<vector<char>> dom(n + 1, vector<char>(n + 1, 0));  // dom[d][v]: d strictly dominates v
    for (int v = 1; v <= n; ++v)
        if (all[v] && v != r) dom[r][v] = 1;
    for (int d = 1; d <= n; ++d) {
        if (d == r || !all[d]) continue;
        vector<char> without = reach(d);
        for (int v = 1; v <= n; ++v)
            if (v != d && all[v] && !without[v]) dom[d][v] = 1;
    }
    vector<int> cnt(n + 1, 0), idom(n + 1, 0);
    for (int d = 1; d <= n; ++d)
        for (int v = 1; v <= n; ++v) cnt[v] += dom[d][v];
    idom[r] = r;
    for (int v = 1; v <= n; ++v) {
        if (v == r || !all[v]) continue;
        int best = 0;
        for (int d = 1; d <= n; ++d)
            if (dom[d][v] && (!best || cnt[d] > cnt[best])) best = d;
        idom[v] = best;
    }
    return idom;
}

static void check_order(const DominatorTree &dt, const vector<int> &idom, int r) {
    vector<int> pos(idom.size(), -1);
    for (int i = 0; i < (int)dt.order.size(); ++i) pos[dt.order[i]] = i;
    assert(!dt.order.empty() && dt.order[0] == r);
    for (int v = 1; v < (int)idom.size(); ++v) {
        assert((pos[v] >= 0) == (idom[v] != 0));
        if (v != r && idom[v]) assert(pos[idom[v]] < pos[v]);
    }
}

static vector<int> both(int n, const vector<pair<int, int>> &e, int r, bool order_check) {
    DominatorTree dt(n);
    vector<vector<int>> g(n + 1);
    for (auto [u, v] : e) dt.add_edge(u, v), g[u].push_back(v);
    vector<int> a = dt.build(r), b = dominators_chk(g, r);
    assert(a == b);
    if (order_check) check_order(dt, a, r);
    return a;
}

int main() {
    for (int it = 0; it < 3000; ++it) {
        int n = rnd(1, 9), m = rnd(0, 3 * n), r = rnd(1, n);
        vector<pair<int, int>> e;
        for (int i = 0; i < m; ++i) e.push_back({rnd(1, n), rnd(1, n)});
        assert(both(n, e, r, true) == brute(n, e, r));
    }
    {  // a path 1 -> 2 -> ... -> n: depth n for the DFS and for eval
        int n = 200000;
        vector<pair<int, int>> e;
        for (int v = 1; v < n; ++v) e.push_back({v, v + 1});
        vector<int> idom = both(n, e, 1, true);
        for (int v = 2; v <= n; ++v) assert(idom[v] == v - 1);
    }
    {  // random graph, plus a ladder i -> i+1, i -> i+2: every vertex can be bypassed, so every idom is the root
        int n = 50000;
        vector<pair<int, int>> e;
        for (int i = 0; i < 2 * n; ++i) e.push_back({rnd(1, n), rnd(1, n)});
        both(n, e, rnd(1, n), true);
        e.clear();
        for (int v = 1; v < n; ++v) e.push_back({v, v + 1});
        for (int v = 1; v + 2 <= n; ++v) e.push_back({v, v + 2});
        vector<int> idom = both(n, e, 1, true);
        for (int v = 2; v <= n; ++v) assert(idom[v] == 1);  // any single vertex k can be bypassed by k - 1 -> k + 1
    }
    cout << "dominator-tree: OK\n";
    return 0;
}
