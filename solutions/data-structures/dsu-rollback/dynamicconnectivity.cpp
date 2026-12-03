// Problem: Dynamic Connectivity
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/2133
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/dsu-rollback/
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/dsu-rollback/dynamicconnectivity/
// Idea: offline dynamic connectivity (templates/data-structures/dsu-rollback-dynamic-connectivity.cpp). Graph state t
// is the graph after the first t events (t = 0..k). Every edge becomes the half-open interval [l, r) of states it is
// alive in; each interval is stored on O(log k) nodes of a segment tree over the states; a DFS of that tree unites a
// node's edges on entry and rolls them back on exit with a DSU that uses union by size and no path compression.
// At leaf t the DSU holds exactly the edges of state t, so its component counter is the answer.
// Vertices 1..n are read directly. O((m + k) log k log n) for n, m, k <= 10^5.

#include <iostream>
#include <map>
#include <numeric>
#include <utility>
#include <vector>

using namespace std;

struct RollbackDSU {
    vector<int> parent, sz, history;  // history: the roots attached by successful unions, in order
    int components;

    explicit RollbackDSU(int n) : parent(n + 1), sz(n + 1, 1), components(n) {
        iota(parent.begin(), parent.end(), 0);
    }
    int find(int x) const {  // no path compression: the forest must stay exactly as unite left it
        while (parent[x] != x) x = parent[x];
        return x;
    }
    bool same(int a, int b) const { return find(a) == find(b); }
    bool unite(int a, int b) {
        a = find(a), b = find(b);
        if (a == b) return false;
        if (sz[a] < sz[b]) swap(a, b);  // union by size: depth stays <= log2 n
        parent[b] = a;
        sz[a] += sz[b];
        --components;
        history.push_back(b);
        return true;
    }
    int snapshot() const { return (int)history.size(); }
    void rollback(int snap) {  // undo the unions made after snapshot() returned snap, newest first
        while ((int)history.size() > snap) {
            int b = history.back(), a = parent[b];
            history.pop_back();
            sz[a] -= sz[b];
            parent[b] = b;
            ++components;
        }
    }
};

struct TimeSegmentTree {
    int T;
    vector<vector<pair<int, int>>> edges;  // edges[node]: alive during the node's whole time range

    explicit TimeSegmentTree(int T) : T(T), edges(4 * max(1, T)) {}
    void add(int l, int r, int u, int v) {  // alive in states l..r-1
        if (l < r) add(1, 0, T, l, r, {u, v});
    }
    template <class F>
    void run(RollbackDSU& dsu, F&& at_leaf) { dfs(1, 0, T, dsu, at_leaf); }

private:
    void add(int node, int lo, int hi, int l, int r, pair<int, int> e) {  // node covers states lo..hi-1
        if (r <= lo || hi <= l) return;
        if (l <= lo && hi <= r) {
            edges[node].push_back(e);
            return;
        }
        int mid = (lo + hi) / 2;
        add(2 * node, lo, mid, l, r, e);
        add(2 * node + 1, mid, hi, l, r, e);
    }
    template <class F>
    void dfs(int node, int lo, int hi, RollbackDSU& dsu, F& at_leaf) {
        int snap = dsu.snapshot();
        for (auto [u, v] : edges[node]) dsu.unite(u, v);
        if (hi - lo == 1) {
            at_leaf(lo, dsu);
        } else {
            int mid = (lo + hi) / 2;
            dfs(2 * node, lo, mid, dsu, at_leaf);
            dfs(2 * node + 1, mid, hi, dsu, at_leaf);
        }
        dsu.rollback(snap);
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m, k;
    if (!(cin >> n >> m >> k)) return 0;
    TimeSegmentTree tst(k + 1);       // states 0..k
    map<pair<int, int>, int> since;   // alive edge (min, max) -> the first state it is in
    for (int i = 0; i < m; ++i) {
        int a, b;
        cin >> a >> b;
        since[{min(a, b), max(a, b)}] = 0;
    }
    for (int i = 1; i <= k; ++i) {
        int t, a, b;
        cin >> t >> a >> b;
        pair<int, int> e = {min(a, b), max(a, b)};
        if (t == 1) {
            since[e] = i;  // in states i, i + 1, ...
        } else {
            tst.add(since[e], i, e.first, e.second);  // gone from state i on
            since.erase(e);
        }
    }
    for (auto [e, l] : since) tst.add(l, k + 1, e.first, e.second);  // alive until the end

    RollbackDSU dsu(n);
    vector<int> ans(k + 1);
    tst.run(dsu, [&](int t, const RollbackDSU& d) { ans[t] = d.components; });
    for (int t = 0; t <= k; ++t) cout << ans[t] << (t == k ? '\n' : ' ');
    return 0;
}
