// Template: static top tree, a balanced binary tree of clusters over a rooted tree (depth O(log n)), used to
//           keep a tree DP up to date under point updates without matrices and without subtraction
// Signal: a tree DP must be reported again after each of many "change the data of vertex v" updates, and the
//         children of a vertex are combined by an operation that has no inverse (a product mod p that can be 0,
//         a max, a min), or the DP is awkward as a matrix; O(log n) per update.
// Assumes: vertices 1..n (index 0 unused), adj has size n + 1 and is an undirected adjacency list of a tree,
//          read directly from a 1-based input; the root is given (default 1). The DP is described by a struct
//          Ops with two types and five functions (Path = a path cluster, whose top vertex hangs below an
//          outside parent and whose bottom has one hole for the subtree of the heavy child below it;
//          Point = a point cluster, a set of whole subtrees hanging below one outside vertex):
//            Path  vertex(int v)                          v alone, v has no light child
//            Path  add_vertex(const Point& light, int v)  v with its light subtrees `light` below it
//            Point add_edge(const Path& p)                a whole heavy path (empty hole) as one subtree
//            Path  compress(const Path& top, const Path& bottom)   bottom fills the hole of top
//            Point rake(const Point& a, const Point& b)   two sets of subtrees below the same vertex
//          The functions read the vertex data from Ops itself; after changing the data of v, call update(v).
// Exposes: StaticTopTree<Ops> t(adj, ops, root); t.answer() = the Path of the whole tree (its hole is empty);
//          t.update(v) recomputes the O(log n) clusters that contain v; t.depth() = height of the cluster tree.
// Complexity: O(n log n) build in the worst case (O(n) Ops calls), O(log n) Ops calls per update, O(n) memory.
// Main trap: compress(top, bottom) is not commutative: top must be the part nearer the root. And the cluster
//            tree must be split by vertex counts (weighted median), not by the number of pieces, or a heavy path
//            with heavy light subtrees makes the depth O(log^2 n).
// Demo: AtCoder ABC351 G "Hash on Tree": f(v) = A_v + product of f(children) (f(leaf) = A_v) mod 998244353;
//       input N Q, p_2..p_N, A_1..A_N, then Q lines "v x" (set A_v = x); prints f(1) after each query.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/dp/dynamic-dp/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/dp/dynamic-dp/abc351g/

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
    return 0;
}
