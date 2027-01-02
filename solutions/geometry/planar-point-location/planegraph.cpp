// Problem: P4073 [WC2013] 平面图 (Plane Graph)
// Judge: Luogu
// Source URL: https://www.luogu.com.cn/problem/P4073
// Topic: geometry, planar point location + minimum bottleneck path on the dual graph
// Idea: trace the faces with half-edges; the sweep finds the segment below each query point, and the face above that segment holds
//       the point. Each edge joins the bounded faces on its two sides in the dual graph: Kruskal by weight, and the answer is the
//       largest weight on the way between the two faces in the DSU tree (union by size, no path compression).
// Limits: 5 <= n, m, q <= 1e5, 0 <= x, y <= 1e7, query coordinates are multiples of 0.5; 5 s, 500 MB.
//         All coordinates are doubled, so every cross product is exact and at most 8e14 in absolute value.
//         O((n + m + q) log) time, O(n + m + q) memory.

#include <algorithm>
#include <climits>
#include <cmath>
#include <cstdio>
#include <numeric>
#include <set>
#include <tuple>
#include <utility>
#include <vector>

using namespace std;

using ll = long long;

struct Pt {
    ll x, y;
    bool operator<(const Pt &o) const { return x != o.x ? x < o.x : y < o.y; }
    bool operator==(const Pt &o) const { return x == o.x && y == o.y; }
};
struct Seg {
    Pt a, b;
};

// > 0: c is left of a -> b, which is "above" when a < b.
ll cross(const Pt &a, const Pt &b, const Pt &c) { return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x); }

struct LowToHigh {  // order of the active segments on the sweep line; every segment has a < b
    using is_transparent = void;
    const vector<Seg> *s;
    bool operator()(int i, int j) const {  // segment i is below segment j
        const Seg &e = (*s)[i], &f = (*s)[j];
        if (f.a < e.a) {  // e starts later: look at e from f
            ll c = cross(f.a, f.b, e.a);
            return (c != 0 ? c : cross(f.a, f.b, e.b)) < 0;
        }
        ll c = cross(e.a, e.b, f.a);
        return (c != 0 ? c : cross(e.a, e.b, f.b)) > 0;
    }
    bool operator()(int i, const Pt &q) const { return cross((*s)[i].a, (*s)[i].b, q) > 0; }
    bool operator()(const Pt &q, int i) const { return cross((*s)[i].a, (*s)[i].b, q) < 0; }
};

// For each query point (never on the drawing): the segment directly below it, or -1.
vector<int> segments_below(vector<Seg> s, const vector<Pt> &q) {
    enum { REMOVE, INSERT, QUERY };
    vector<tuple<Pt, int, int>> ev;
    for (int i = 0; i < (int)s.size(); ++i) {
        if (s[i].b < s[i].a) swap(s[i].a, s[i].b);
        ev.push_back({s[i].a, INSERT, i});
        ev.push_back({s[i].b, REMOVE, i});
    }
    for (int i = 0; i < (int)q.size(); ++i) ev.push_back({q[i], QUERY, i});
    sort(ev.begin(), ev.end());
    set<int, LowToHigh> active(LowToHigh{&s});
    vector<set<int, LowToHigh>::iterator> where(s.size());
    vector<int> res(q.size(), -1);
    for (auto &[p, type, i] : ev) {
        if (type == REMOVE) {
            active.erase(where[i]);
        } else if (type == INSERT) {
            where[i] = active.insert(i).first;
        } else {
            auto it = active.upper_bound(p);
            if (it != active.begin()) res[i] = *prev(it);
        }
    }
    return res;
}

struct Subdivision {
    int faces = 1;
    vector<Seg> s;
    vector<int> left;

    Subdivision(const vector<Pt> &p, const vector<pair<int, int>> &edges) : left(2 * edges.size()) {
        int H = 2 * edges.size();
        vector<int> from(H), nxt(H), walk(H, -1);
        vector<vector<int>> out(p.size());
        for (int i = 0; i < H / 2; ++i) {
            auto [u, v] = edges[i];
            if (p[v] < p[u]) swap(u, v);
            s.push_back({p[u], p[v]});
            from[2 * i] = u, from[2 * i + 1] = v;  // 2i goes up in (x, y) order, 2i + 1 comes back
            out[u].push_back(2 * i), out[v].push_back(2 * i + 1);
        }
        for (int v = 1; v < (int)p.size(); ++v) {
            sort(out[v].begin(), out[v].end(), [&](int g, int h) {  // counterclockwise, starting just after "down"
                if (g % 2 != h % 2) return g % 2 < h % 2;            // even half-edges leave to a larger point
                return cross(p[v], p[from[g ^ 1]], p[from[h ^ 1]]) > 0;
            });
            int d = out[v].size();
            for (int k = 0; k < d; ++k) nxt[out[v][k] ^ 1] = out[v][(k + d - 1) % d];
        }
        vector<int> face;  // of each walk
        for (int b = 0; b < H; ++b) {
            if (walk[b] >= 0) continue;
            __int128 sum = 0;  // twice the signed area; a partial sum can be much larger than the final one
            for (int h = b; walk[h] < 0; h = nxt[h]) {
                walk[h] = face.size();
                sum += p[from[h]].x * p[from[h ^ 1]].y - p[from[h]].y * p[from[h ^ 1]].x;
            }
            face.push_back(sum > 0 ? faces++ : 0);  // connected drawing: the walk with area <= 0 is the outer face
        }
        for (int h = 0; h < H; ++h) left[h] = face[walk[h]];
    }

    vector<int> locate(const vector<Pt> &q) const {
        vector<int> res;
        for (int e : segments_below(s, q)) res.push_back(e < 0 ? 0 : left[2 * e]);
        return res;
    }
};

struct Bottleneck {  // DSU without path compression: the link weights do not decrease on the way up
    vector<int> parent, size, weight;
    Bottleneck(int n) : parent(n), size(n, 1), weight(n, INT_MAX) { iota(parent.begin(), parent.end(), 0); }
    int root(int v) const {
        while (parent[v] != v) v = parent[v];
        return v;
    }
    void unite(int u, int v, int w) {
        u = root(u), v = root(v);
        if (u == v) return;
        if (size[u] > size[v]) swap(u, v);
        parent[u] = v, size[v] += size[u], weight[u] = w;
    }
    int query(int u, int v) const {  // the smallest possible largest weight between u and v, 0 for u = v, -1 if separated
        int ans = 0;
        while (u != v) {
            if (weight[u] > weight[v]) swap(u, v);
            if (weight[u] == INT_MAX) return -1;
            ans = weight[u], u = parent[u];
        }
        return ans;
    }
};

ll twice() {
    double x;
    if (scanf("%lf", &x) != 1) return 0;
    return llround(2 * x);  // exact: the input is a multiple of 0.5
}

int main() {
    int n, m, q;
    if (scanf("%d %d", &n, &m) != 2) return 0;
    vector<Pt> p(n + 1);
    for (int v = 1; v <= n; ++v) p[v].x = twice(), p[v].y = twice();
    vector<pair<int, int>> edges(m);
    vector<int> w(m);
    for (int i = 0; i < m; ++i)
        if (scanf("%d %d %d", &edges[i].first, &edges[i].second, &w[i]) != 3) return 0;
    if (scanf("%d", &q) != 1) return 0;
    vector<Pt> pts(2 * q);
    for (auto &t : pts) t.x = twice(), t.y = twice();

    Subdivision d(p, edges);
    vector<int> face = d.locate(pts), by(m);
    iota(by.begin(), by.end(), 0);
    sort(by.begin(), by.end(), [&](int i, int j) { return w[i] < w[j]; });
    Bottleneck b(d.faces);
    for (int i : by)
        if (d.left[2 * i] && d.left[2 * i + 1]) b.unite(d.left[2 * i], d.left[2 * i + 1], w[i]);  // never through the outer face
    for (int i = 0; i < q; ++i) {
        int s = face[2 * i], t = face[2 * i + 1];
        printf("%d\n", s && t ? b.query(s, t) : -1);
    }
    return 0;
}
