// Template: DSU with rollback + offline dynamic connectivity (segment tree over time)
// Signal: edges are added AND removed, every event is known in advance, and after each event the question is about
//         connectivity (number of components, same(u, v), the size of a component).
// Assumes: vertices 1..n; graph states t = 0..T-1 (state t = the graph after the first t events, state 0 = the start);
//          an edge alive in states l..r-1 is added as the half-open interval [l, r).
// Exposes: RollbackDSU: unite(a, b), find(x), same(a, b), components, snapshot(), rollback(snap).
//          TimeSegmentTree(T): add(l, r, u, v) stores the edge on O(log T) nodes; run(dsu, at_leaf) walks the tree,
//          unites a node's edges on entry, calls at_leaf(t, dsu) at every state t, and rolls back on exit.
// How: union by size WITHOUT path compression keeps every find at O(log n) and every union a single parent change,
//      so undoing the last union is one pop of the history stack.
// Complexity: O((m + k) log T log n) time for m + k intervals, O((m + k) log T) memory; recursion depth only log2 T.
// Main trap: path compression (rollback then restores a wrong forest), closed intervals [l, r] (one state too many),
//            edges not normalized to (min, max) when matching an add with its remove.
// Demo input: CSES 2133 Dynamic Connectivity: n m k, m edges, k events "t a b" (1 = add, 2 = remove).
// Demo output: k + 1 component counts (before the first event, then after each event).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/dsu-rollback/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/dsu-rollback/dynamicconnectivity/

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
