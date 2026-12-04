// Library Checker: Point Set Tree Path Composite Sum (Fixed Root), solved with a static top tree instead of
// HLD + segment tree (pointsettreepathcompositesum.cpp). A tree on N vertices (root 0), a value a_v on every
// vertex and a linear function f_e(x) = b_e x + c_e on every edge; P(y) applies the functions of the path
// 0 -> y to a_y, innermost first. After each update of one a_w or one (b_e, c_e), print sum_v P(v) mod 998244353.
// The StaticTopTree struct is templates/dp/static-top-tree.cpp unchanged; only the five cluster functions are
// new. The function of an edge is stored at its child endpoint (the root gets the identity 1 x + 0), and every
// cluster includes the edge above its top vertex. O(log N) per query, no subtraction anywhere.
// Input vertices are 0-based; they are converted once to 1..N right after reading (the site's graph convention).
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/dp/dynamic-dp/
#include <algorithm>
#include <cstdint>
#include <cstdio>
#include <string>
#include <vector>

using namespace std;

static constexpr uint64_t MOD = 998244353;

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

// A Path cluster (top vertex t, hole below its bottom vertex), seen from the parent of t:
//   (p, q) = the composite of the edge functions from t's edge down to the bottom vertex's edge, so a subtree
//            with sum S' and size cnt' hanging at the hole adds p S' + q cnt';
//   (s, cnt) = sum of P over the cluster's own vertices (from the parent of t) and their number.
// A Point cluster: (s, cnt) of a set of subtrees, each with the edge to the vertex they hang from.
struct CompositeOps {
    struct Path { uint64_t p = 1, q = 0, s = 0, cnt = 0; };
    struct Point { uint64_t s = 0, cnt = 0; };
    vector<uint64_t> a, eb, ec;  // eb/ec: the function of the edge from v to its parent
    Path vertex(int v) { return add_vertex(Point{}, v); }
    Path add_vertex(const Point& l, int v) {  // b (a_v + l.s) + c (1 + l.cnt)
        uint64_t b = eb[v], c = ec[v];
        return {b, c, (b * ((a[v] + l.s) % MOD) + c * ((1 + l.cnt) % MOD)) % MOD, l.cnt + 1};
    }
    Point add_edge(const Path& x) { return {x.s, x.cnt}; }
    Path compress(const Path& t, const Path& b) {  // t(b(x)): b fills the hole of t
        return {t.p * b.p % MOD, (t.p * b.q + t.q) % MOD, (t.s + t.p * b.s + t.q * (b.cnt % MOD)) % MOD, t.cnt + b.cnt};
    }
    Point rake(const Point& x, const Point& y) { return {(x.s + y.s) % MOD, x.cnt + y.cnt}; }
};

static char buf[1 << 25];
size_t blen, bpos;
uint64_t rd() {
    while (bpos < blen && (buf[bpos] < '0' || buf[bpos] > '9')) ++bpos;
    uint64_t x = 0;
    while (bpos < blen && buf[bpos] >= '0' && buf[bpos] <= '9') x = x * 10 + (buf[bpos++] - '0');
    return x;
}

int main() {
    blen = fread(buf, 1, sizeof(buf), stdin);
    int n = (int)rd(), q = (int)rd();
    CompositeOps ops;
    ops.a.assign(n + 1, 0), ops.eb.assign(n + 1, 1), ops.ec.assign(n + 1, 0);
    for (int v = 1; v <= n; ++v) ops.a[v] = rd();
    vector<vector<int>> adj(n + 1);
    vector<int> eu(n), ev(n), echild(n);
    vector<uint64_t> b0(n), c0(n);
    for (int i = 0; i + 1 < n; ++i) {
        eu[i] = (int)rd() + 1, ev[i] = (int)rd() + 1, b0[i] = rd(), c0[i] = rd();  // 0-based -> 1..N
        adj[eu[i]].push_back(ev[i]), adj[ev[i]].push_back(eu[i]);
    }
    vector<int> parent(n + 1, 0), order{1};
    for (size_t i = 0; i < order.size(); ++i)
        for (int u : adj[order[i]])
            if (u != parent[order[i]]) parent[u] = order[i], order.push_back(u);
    for (int i = 0; i + 1 < n; ++i) {
        echild[i] = parent[ev[i]] == eu[i] ? ev[i] : eu[i];
        ops.eb[echild[i]] = b0[i], ops.ec[echild[i]] = c0[i];
    }
    StaticTopTree<CompositeOps> t(adj, ops, 1);
    string out;
    char tmp[24];
    while (q--) {
        if (rd() == 0) {
            int w = (int)rd() + 1;
            ops.a[w] = rd();
            t.update(w);
        } else {
            int c = echild[rd()];
            ops.eb[c] = rd(), ops.ec[c] = rd();
            t.update(c);  // the edge function lives in the cluster of its child endpoint
        }
        int len = snprintf(tmp, sizeof(tmp), "%llu\n", (unsigned long long)t.answer().s);
        out.append(tmp, len);
    }
    fwrite(out.data(), 1, out.size(), stdout);
}
