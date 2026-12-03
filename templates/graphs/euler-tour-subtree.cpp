// Template: Euler tour (DFS entry order) of a rooted tree + Fenwick tree for subtree sums, iteratively
// Signal: a static rooted tree, values on vertices, point updates and "sum over the subtree of u" queries.
// Assumes: vertices 1..n (vertex 0 unused), adj of size n + 1, an undirected tree read directly from 1-based input;
//          entry times tin[u] in 1..n, tout[u] = the largest entry time inside the subtree of u, so the subtree of u is
//          exactly the positions [tin[u], tout[u]] (inclusive) and its size is tout[u] - tin[u] + 1;
//          the Fenwick tree is 1-based (add(i, x), sum_range(l, r) = sum_prefix(r) - sum_prefix(l - 1)).
// Exposes: euler_tour(adj, root) -> tin, tout, order (order[t] = the vertex entered at time t);
//          SubtreeSum(adj, root, value) with point_add(u, delta), point_set(u, x), subtree_sum(u).
// Complexity: O(n) time for the tour, O(n log n) to fill the Fenwick tree, O(log n) per update or query;
//             O(n) memory; no recursion, so a path of 10^6 vertices is fine.
// Main trap: mixing this inclusive [tin, tout] with the half-open [tin, tout) convention (tout = timer after leaving u),
//            and confusing this one-entry-per-vertex order with the full Euler tour (2n - 1 entries) used for LCA.
// Demo input: n, then n values, then n - 1 edges "a b", then the root.
// Demo output: three lines for v = 1..n: tin, tout, the subtree sum of v.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/euler-tour-subtree/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/euler-tour-subtree/subtreequeries/

#include <iostream>
#include <vector>

using namespace std;

struct Fenwick {
    int n;
    vector<long long> bit;

    explicit Fenwick(int n) : n(n), bit(n + 1, 0) {}

    void add(int idx, long long delta) {
        for (; idx <= n; idx += idx & -idx) bit[idx] += delta;
    }

    long long sum_prefix(int idx) const {
        long long result = 0;
        for (; idx > 0; idx -= idx & -idx) result += bit[idx];
        return result;
    }

    long long sum_range(int l, int r) const { return sum_prefix(r) - sum_prefix(l - 1); }
};

struct EulerTour {
    vector<int> tin, tout, order;  // order[t] = the vertex with tin = t (t = 1..n)
};

EulerTour euler_tour(const vector<vector<int>>& adj, int root) {
    int n = static_cast<int>(adj.size()) - 1;  // vertices 1..n
    EulerTour e;
    e.tin.assign(n + 1, 0);
    e.tout.assign(n + 1, 0);
    e.order.assign(n + 1, 0);
    vector<int> parent(n + 1, 0), next(n + 1, 0);  // next[u] = next index to read in adj[u]
    vector<int> stack = {root};
    int timer = 0;
    e.tin[root] = ++timer;
    e.order[timer] = root;
    while (!stack.empty()) {
        int u = stack.back();
        if (next[u] < static_cast<int>(adj[u].size())) {
            int v = adj[u][next[u]++];
            if (v == parent[u]) continue;  // the edge back up; the root's parent 0 is never a neighbour
            parent[v] = u;
            e.tin[v] = ++timer;  // enter v
            e.order[timer] = v;
            stack.push_back(v);
        } else {
            e.tout[u] = timer;  // leave u: its whole subtree got the times tin[u]..timer
            stack.pop_back();
        }
    }
    return e;
}

struct SubtreeSum {
    EulerTour e;
    Fenwick fw;
    vector<long long> value;  // value[1..n], the current value of each vertex

    SubtreeSum(const vector<vector<int>>& adj, int root, const vector<long long>& values)
        : e(euler_tour(adj, root)), fw(static_cast<int>(adj.size()) - 1), value(values) {
        for (int v = 1; v < static_cast<int>(value.size()); ++v) fw.add(e.tin[v], value[v]);
    }

    void point_add(int u, long long delta) {
        value[u] += delta;
        fw.add(e.tin[u], delta);
    }

    void point_set(int u, long long x) { point_add(u, x - value[u]); }

    long long subtree_sum(int u) const { return fw.sum_range(e.tin[u], e.tout[u]); }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<long long> value(n + 1, 0);
    for (int v = 1; v <= n; ++v) cin >> value[v];
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < n - 1; ++i) {
        int a, b;
        cin >> a >> b;
        adj[a].push_back(b);
        adj[b].push_back(a);
    }
    int root;
    cin >> root;
    SubtreeSum t(adj, root, value);
    for (int v = 1; v <= n; ++v) cout << t.e.tin[v] << (v < n ? ' ' : '\n');
    for (int v = 1; v <= n; ++v) cout << t.e.tout[v] << (v < n ? ' ' : '\n');
    for (int v = 1; v <= n; ++v) cout << t.subtree_sum(v) << (v < n ? ' ' : '\n');
    return 0;
}
