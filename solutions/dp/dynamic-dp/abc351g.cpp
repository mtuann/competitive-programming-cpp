// AtCoder ABC351 G - Hash on Tree: a rooted tree (root 1, p_i < i) with values A_v; f(v) = A_v for a leaf and
// A_v + (product of f over the children of v) otherwise; after each of Q updates "A_v = x", print f(1) mod
// 998244353; N, Q up to 2e5. Static top tree, O(log N) per update, no modular inverse (f can be 0 mod p).
// The code is templates/dp/static-top-tree.cpp unchanged (its demo main reads this input).
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/dp/dynamic-dp/
#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

template <class Ops>
struct StaticTopTree {
    using Path = typename Ops::Path;
    using Point = typename Ops::Point;
    enum Type { VERTEX, ADD_VERTEX, ADD_EDGE, COMPRESS, RAKE };

    Ops& ops;
    int n, root, top = -1;
    vector<int> parent, heavy, sz;                // the rooted tree, heavy child = largest subtree (0 = none)
    vector<vector<int>> light;                    // light children of each vertex
    vector<int> L, R, up, vtx, weight;            // cluster tree: children, parent, vertex of a leaf, size
    vector<Type> type;
    vector<Path> path;                            // value of a path cluster (VERTEX, ADD_VERTEX, COMPRESS)
    vector<Point> point;                          // value of a point cluster (ADD_EDGE, RAKE)
    vector<int> node_of;                          // the cluster that adds vertex v (VERTEX or ADD_VERTEX)

    StaticTopTree(const vector<vector<int>>& adj, Ops& o, int r = 1)
        : ops(o), n((int)adj.size() - 1), root(r), parent(n + 1, 0), heavy(n + 1, 0), sz(n + 1, 1),
          light(n + 1), node_of(n + 1, -1) {
        vector<int> order{root};                  // BFS order: no recursion on the tree
        for (size_t i = 0; i < order.size(); ++i)
            for (int u : adj[order[i]])
                if (u != parent[order[i]]) parent[u] = order[i], order.push_back(u);
        for (int i = n - 1; i > 0; --i) sz[parent[order[i]]] += sz[order[i]];
        for (int v : order) {
            for (int u : adj[v])
                if (u != parent[v] && (heavy[v] == 0 || sz[u] > sz[heavy[v]])) heavy[v] = u;
            for (int u : adj[v])
                if (u != parent[v] && u != heavy[v]) light[v].push_back(u);
        }
        top = build_path(root);
    }

    Path answer() const { return path[top]; }

    void update(int v) {
        for (int x = node_of[v]; x != -1; x = up[x]) pull(x);
    }

    int depth() const {
        int best = 0;
        for (int x = 0; x < (int)type.size(); ++x) {
            int d = 0;
            for (int y = x; up[y] != -1; y = up[y]) ++d;
            best = max(best, d);
        }
        return best;
    }

private:
    int make(Type t, int l, int r, int v, int w) {
        type.push_back(t), L.push_back(l), R.push_back(r), up.push_back(-1), vtx.push_back(v), weight.push_back(w);
        path.emplace_back(), point.emplace_back();
        int x = (int)type.size() - 1;
        if (l != -1) up[l] = x;
        if (r != -1) up[r] = x;
        pull(x);
        return x;
    }

    void pull(int x) {  // recompute cluster x from its children
        switch (type[x]) {
            case VERTEX: path[x] = ops.vertex(vtx[x]); break;
            case ADD_VERTEX: path[x] = ops.add_vertex(point[L[x]], vtx[x]); break;
            case ADD_EDGE: point[x] = ops.add_edge(path[L[x]]); break;
            case COMPRESS: path[x] = ops.compress(path[L[x]], path[R[x]]); break;
            case RAKE: point[x] = ops.rake(point[L[x]], point[R[x]]); break;
        }
    }

    // Balanced merge of the pieces c[lo, hi) (in order) with COMPRESS or RAKE. The piece k at the weighted
    // median is put between the merges of both sides, each of which has at most half of the total weight.
    int merge(const vector<int>& c, int lo, int hi, Type t) {
        if (hi - lo == 1) return c[lo];
        int total = 0;
        for (int i = lo; i < hi; ++i) total += weight[c[i]];
        int k = lo, prefix = weight[c[lo]];
        while (2 * prefix < total) prefix += weight[c[++k]];
        int x = c[k];
        if (lo < k) {
            int l = merge(c, lo, k, t);
            x = make(t, l, x, -1, weight[l] + weight[x]);
        }
        if (k + 1 < hi) {
            int r = merge(c, k + 1, hi, t);
            x = make(t, x, r, -1, weight[x] + weight[r]);
        }
        return x;
    }

    int build_path(int h) {  // the heavy path starting at h, top first
        vector<int> pieces;
        for (int v = h; v != 0; v = heavy[v]) pieces.push_back(build_vertex(v));
        return merge(pieces, 0, (int)pieces.size(), COMPRESS);
    }

    int build_vertex(int v) {  // v together with its light subtrees
        if (light[v].empty()) return node_of[v] = make(VERTEX, -1, -1, v, 1);
        vector<int> pieces;
        for (int c : light[v]) {
            int p = build_path(c);
            pieces.push_back(make(ADD_EDGE, p, -1, -1, weight[p]));
        }
        int l = merge(pieces, 0, (int)pieces.size(), RAKE);
        return node_of[v] = make(ADD_VERTEX, l, -1, v, weight[l] + 1);
    }
};

// Demo DP (ABC351 G): a Path is the affine map x -> a x + b that gives f(top) from the value x of the subtree
// hanging at the hole (x = 0 when the hole is empty, which turns a leaf's A + 1 * 0 into A); a Point is the
// product of f over a set of subtrees.
static constexpr long long MOD = 998244353;

struct HashOps {
    struct Path { long long a = 1, b = 0; };
    using Point = long long;
    vector<long long> A;
    Path vertex(int v) { return {1, A[v]}; }
    Path add_vertex(const Point& light, int v) { return {light, A[v]}; }
    Point add_edge(const Path& p) { return p.b; }
    Path compress(const Path& t, const Path& b) { return {t.a * b.a % MOD, (t.a * b.b + t.b) % MOD}; }
    Point rake(const Point& x, const Point& y) { return x * y % MOD; }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    cin >> n >> q;
    vector<vector<int>> adj(n + 1);
    for (int i = 2; i <= n; ++i) {
        int p;
        cin >> p;
        adj[p].push_back(i), adj[i].push_back(p);
    }
    HashOps ops;
    ops.A.assign(n + 1, 0);
    for (int i = 1; i <= n; ++i) cin >> ops.A[i];
    StaticTopTree<HashOps> t(adj, ops);
    while (q--) {
        int v;
        long long x;
        cin >> v >> x;
        ops.A[v] = x;
        t.update(v);
        cout << t.answer().b << '\n';
    }
}
