// Template: dynamic DP on a tree (maximum-weight independent set with point updates), HLD + segment tree of
//           2 x 2 (max, +) matrices
// Signal: a tree DP whose answer must be reported again after each of many "change the weight of v" updates;
//         recomputing the DP costs O(n) per update, this costs O(log^2 n).
// Assumes: vertices 1..n (index 0 unused, parent[root] = 0), adj has size n + 1 and is an undirected adjacency
//          list of a tree, read directly from a 1-based input; w[1..n] are the weights (negative allowed);
//          root 1. Positions pos[v] are 1..n and every heavy chain is the interval [pos[head], pos[bottom]].
//          The segment tree is recursive, node 1, range [1, n]; it stores the product M[pos 1] x ... x M[pos n]
//          in position order (top of a chain first).
// Exposes: DynamicDP d(adj, w); d.answer() = maximum weight of an independent set (0 = the empty set);
//          d.set(v, x) sets w[v] = x and keeps the answer up to date.
// Complexity: O(n) to build (plus O(n) segment-tree build), O(log^2 n) per update: O(log n) chains, one
//             segment-tree point update and two chain products per chain; O(n) memory.
// Main trap: multiplying the chain in the wrong order ((max, +) products do not commute), and updating the
//            parent's light sums with the new chain value instead of the difference new - old.
// Demo input: n m, the n weights, n - 1 edges, then m lines "x y" (set w[x] = y); prints the answer after each.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/dp/dynamic-dp/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/dp/dynamic-dp/p4719/

#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

// (max, +) 2 x 2 matrix. NEG is minus infinity, kept exact: a term with a NEG factor is skipped, so
// NEG + x is never formed, nothing drifts and nothing overflows.
static constexpr long long NEG = -(1LL << 60);

struct Mat {
    long long a[2][2];
};

Mat mul(const Mat& x, const Mat& y) {  // (x * y)[i][j] = max_k x[i][k] + y[k][j]
    Mat r;
    for (int i = 0; i < 2; ++i)
        for (int j = 0; j < 2; ++j) {
            r.a[i][j] = NEG;
            for (int k = 0; k < 2; ++k)
                if (x.a[i][k] != NEG && y.a[k][j] != NEG) r.a[i][j] = max(r.a[i][j], x.a[i][k] + y.a[k][j]);
        }
    return r;
}

struct DynamicDP {
    int n;
    vector<vector<int>> adj;
    vector<long long> w, g0, g1;  // g0[v] = sum over light children c of max(f0, f1); g1[v] = w[v] + sum of f0
    vector<int> parent, sz, heavy, head, pos, bottom, at;  // at[pos[v]] = v; bottom[h] = last pos of chain h
    vector<Mat> t;

    // The matrix of v: (f0, f1)(v) = M_v * (f0, f1)(heavy child); a leaf uses the vector (0, 0).
    Mat leaf(int v) const { return Mat{{{g0[v], g0[v]}, {g1[v], NEG}}}; }

    void build(int node, int l, int r) {
        if (l == r) { t[node] = leaf(at[l]); return; }
        int m = (l + r) / 2;
        build(2 * node, l, m);
        build(2 * node + 1, m + 1, r);
        t[node] = mul(t[2 * node], t[2 * node + 1]);
    }
    void update(int node, int l, int r, int p) {
        if (l == r) { t[node] = leaf(at[l]); return; }
        int m = (l + r) / 2;
        if (p <= m) update(2 * node, l, m, p);
        else update(2 * node + 1, m + 1, r, p);
        t[node] = mul(t[2 * node], t[2 * node + 1]);
    }
    Mat query(int node, int l, int r, int ql, int qr) const {  // product over [ql, qr], left to right
        if (ql <= l && r <= qr) return t[node];
        int m = (l + r) / 2;
        if (qr <= m) return query(2 * node, l, m, ql, qr);
        if (ql > m) return query(2 * node + 1, m + 1, r, ql, qr);
        return mul(query(2 * node, l, m, ql, qr), query(2 * node + 1, m + 1, r, ql, qr));
    }
    // (f0, f1) of the chain head h: the chain product applied to the vector (0, 0) below the chain's end.
    pair<long long, long long> chain(int h) const {
        Mat p = query(1, 1, n, pos[h], bottom[h]);
        return {max(p.a[0][0], p.a[0][1]), max(p.a[1][0], p.a[1][1])};
    }

    DynamicDP(const vector<vector<int>>& g, const vector<long long>& weights)
        : n((int)g.size() - 1), adj(g), w(weights), g0(n + 1, 0), g1(n + 1, 0), parent(n + 1, 0), sz(n + 1, 1),
          heavy(n + 1, 0), head(n + 1, 0), pos(n + 1, 0), bottom(n + 1, 0), at(n + 1, 0), t(4 * n + 4) {
        vector<int> order{1};  // BFS order from root 1: parents before children, no recursion
        for (size_t i = 0; i < order.size(); ++i)
            for (int u : adj[order[i]])
                if (u != parent[order[i]]) parent[u] = order[i], order.push_back(u);
        for (int i = n - 1; i > 0; --i) sz[parent[order[i]]] += sz[order[i]];
        for (int v : order)
            for (int u : adj[v])
                if (u != parent[v] && (!heavy[v] || sz[u] > sz[heavy[v]])) heavy[v] = u;
        int cur = 0;  // positions: walk every chain from its head, heavy child next
        for (int v : order)
            if (v == 1 || heavy[parent[v]] != v)
                for (int u = v; u; u = heavy[u]) head[u] = v, pos[u] = ++cur, at[cur] = u, bottom[v] = cur;
        // Plain tree DP once, children before parents; light children feed g0 / g1.
        vector<long long> f0(n + 1, 0), f1(n + 1, 0);
        for (int i = n - 1; i >= 0; --i) {
            int v = order[i];
            g1[v] += w[v];
            f0[v] = g0[v] + (heavy[v] ? max(f0[heavy[v]], f1[heavy[v]]) : 0);
            f1[v] = g1[v] + (heavy[v] ? f0[heavy[v]] : 0);
            int p = parent[v];
            if (p && heavy[p] != v) g0[p] += max(f0[v], f1[v]), g1[p] += f0[v];
        }
        build(1, 1, n);
    }

    long long answer() const {
        auto [a, b] = chain(1);
        return max(a, b);
    }

    void set(int v, long long x) {
        g1[v] += x - w[v];
        w[v] = x;
        while (v) {
            int h = head[v];
            auto [o0, o1] = chain(h);  // the head's values before the change
            update(1, 1, n, pos[v]);
            auto [n0, n1] = chain(h);  // ... and after it
            int p = parent[h];         // h is a light child of p: patch p's light sums by the difference
            if (p) g0[p] += max(n0, n1) - max(o0, o1), g1[p] += n0 - o0;
            v = p;
        }
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    if (!(cin >> n >> m)) return 0;
    vector<long long> w(n + 1, 0);
    for (int i = 1; i <= n; ++i) cin >> w[i];
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < n - 1; ++i) {
        int u, v;
        cin >> u >> v;
        adj[u].push_back(v);
        adj[v].push_back(u);
    }
    DynamicDP d(adj, w);
    while (m--) {
        int x;
        long long y;
        cin >> x >> y;
        d.set(x, y);
        cout << d.answer() << '\n';
    }
    return 0;
}
