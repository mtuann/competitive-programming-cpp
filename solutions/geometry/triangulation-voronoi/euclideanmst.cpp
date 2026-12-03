// Problem: Euclidean MST
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/euclidean_mst
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/geometry/triangulation-voronoi/euclideanmst/
//
// Some minimum spanning tree of the complete Euclidean graph uses only Delaunay edges: if pq is an MST edge, the circle
// with diameter pq is empty (a point inside it would be closer to both p and q), and an edge with an empty circle
// through its endpoints is a Delaunay edge. The Delaunay triangulation has at most 3N - 6 edges, so Kruskal on it costs
// O(N log N) instead of O(N^2) on the complete graph.
//
// Duplicated points (the statement allows them) are merged by the template; each copy is joined to its representative
// with an edge of length 0. Weights are compared as squared lengths, exact in long long (at most 8e8 here).

#include <algorithm>
#include <array>
#include <cstdio>
#include <numeric>
#include <utility>
#include <vector>

using namespace std;

using ll = long long;
using i128 = __int128;

struct Pt {
    ll x, y;
    bool operator<(const Pt &o) const { return x != o.x ? x < o.x : y < o.y; }
    bool operator==(const Pt &o) const { return x == o.x && y == o.y; }
};

// cross(b - a, c - a): > 0 when c is left of a -> b. |terms| <= (2C)^2, so <= 8C^2 < 9.2e18 for C <= 9e8.
ll orient(const Pt &a, const Pt &b, const Pt &c) {
    return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}

// > 0 exactly when d lies strictly inside the circle through a, b, c (given counter-clockwise).
// Everything is translated by d first: each coordinate difference is at most 2C, each lift and each 2x2 minor at most 8C^2
// (long long), each product at most 64C^4 and the sum at most 192C^4 < 2^127 for C <= 9e8.
bool in_circle(const Pt &a, const Pt &b, const Pt &c, const Pt &d) {
    ll ax = a.x - d.x, ay = a.y - d.y, bx = b.x - d.x, by = b.y - d.y, cx = c.x - d.x, cy = c.y - d.y;
    ll la = ax * ax + ay * ay, lb = bx * bx + by * by, lc = cx * cx + cy * cy;
    i128 det = (i128)la * (bx * cy - by * cx) + (i128)lb * (cx * ay - cy * ax) + (i128)lc * (ax * by - ay * bx);
    return det > 0;
}

struct Delaunay {
    vector<array<int, 3>> tris;
    vector<pair<int, int>> edges;
    vector<int> rep;
};

namespace delaunay_detail {

// Quad-edge records: edge q has the four records 4q (the edge), 4q+1 (its dual), 4q+2 (the edge reversed), 4q+3.
struct QuadEdges {
    vector<int> nxt, org;   // onext pointer; origin vertex (index into the sorted points), -1 for dual records
    vector<char> dead;
    vector<int> freed;      // deleted edges, reused by make_edge
    const vector<Pt> &p;
    explicit QuadEdges(const vector<Pt> &pts) : p(pts) {}

    static int rot(int e) { return (e & ~3) | ((e + 1) & 3); }
    static int sym(int e) { return e ^ 2; }
    int onext(int e) const { return nxt[e]; }
    int oprev(int e) const { return rot(nxt[rot(e)]); }
    int lnext(int e) const { return rot(nxt[sym(rot(e))]); }
    int dest(int e) const { return org[sym(e)]; }

    int make_edge(int a, int b) {
        int e;
        if (!freed.empty()) {   // reuse a deleted edge: the merge deletes about as many edges as it keeps
            e = 4 * freed.back();
            freed.pop_back();
            dead[e >> 2] = 0;
            nxt[e] = e, nxt[e + 1] = e + 3, nxt[e + 2] = e + 2, nxt[e + 3] = e + 1;
            org[e] = a, org[e + 1] = -1, org[e + 2] = b, org[e + 3] = -1;
            return e;
        }
        e = (int)nxt.size();
        nxt.insert(nxt.end(), {e, e + 3, e + 2, e + 1});
        org.insert(org.end(), {a, -1, b, -1});
        dead.push_back(0);
        return e;
    }
    void splice(int a, int b) {
        int al = rot(nxt[a]), be = rot(nxt[b]);
        swap(nxt[al], nxt[be]);
        swap(nxt[a], nxt[b]);
    }
    void remove(int e) {
        splice(e, oprev(e));
        splice(sym(e), oprev(sym(e)));
        dead[e >> 2] = 1;
        freed.push_back(e >> 2);
    }
    int connect(int a, int b) {   // a new edge from dest(a) to org(b), in the face left of both
        int e = make_edge(dest(a), org[b]);
        splice(e, lnext(a));
        splice(sym(e), b);
        return e;
    }
    bool left_of(int v, int e) const { return orient(p[org[e]], p[dest(e)], p[v]) > 0; }
    bool right_of(int v, int e) const { return orient(p[org[e]], p[dest(e)], p[v]) < 0; }

    // Triangulates p[l..r] (sorted by x, then y). Returns two hull edges: one leaving the leftmost point (the hull to its
    // left traversed counter-clockwise) and one leaving the rightmost point (traversed clockwise). The merge starts from them.
    pair<int, int> build(int l, int r) {
        if (r - l == 1) {
            int e = make_edge(l, r);
            return {e, sym(e)};
        }
        if (r - l == 2) {
            int a = make_edge(l, l + 1), b = make_edge(l + 1, r);
            splice(sym(a), b);
            ll s = orient(p[l], p[l + 1], p[r]);
            if (s == 0) return {a, sym(b)};   // three collinear points: just the path
            int c = connect(b, a);
            if (s > 0) return {a, sym(b)};
            return {sym(c), c};
        }
        int mid = (l + r) / 2;
        auto [ldo, ldi] = build(l, mid);
        auto [rdi, rdo] = build(mid + 1, r);
        // Lower common tangent of the two halves.
        while (true) {
            if (left_of(org[rdi], ldi)) ldi = lnext(ldi);
            else if (right_of(org[ldi], rdi)) rdi = onext(sym(rdi));
            else break;
        }
        int basel = connect(sym(rdi), ldi);
        if (org[ldi] == org[ldo]) ldo = sym(basel);
        if (org[rdi] == org[rdo]) rdo = basel;
        auto valid = [&](int e) { return right_of(dest(e), basel); };
        // Zip the halves together from the bottom, deleting every edge whose circle the new edge would break.
        while (true) {
            int lcand = onext(sym(basel));
            if (valid(lcand))
                while (in_circle(p[dest(basel)], p[org[basel]], p[dest(lcand)], p[dest(onext(lcand))])) {
                    int t = onext(lcand);
                    remove(lcand);
                    lcand = t;
                }
            int rcand = oprev(basel);
            if (valid(rcand))
                while (in_circle(p[dest(basel)], p[org[basel]], p[dest(rcand)], p[dest(oprev(rcand))])) {
                    int t = oprev(rcand);
                    remove(rcand);
                    rcand = t;
                }
            if (!valid(lcand) && !valid(rcand)) break;   // reached the upper common tangent
            if (!valid(lcand) || (valid(rcand) && in_circle(p[dest(lcand)], p[org[lcand]], p[org[rcand]], p[dest(rcand)])))
                basel = connect(rcand, sym(basel));
            else
                basel = connect(sym(basel), sym(lcand));
        }
        return {ldo, rdo};
    }
};

}  // namespace delaunay_detail

Delaunay delaunay(const vector<Pt> &pts) {
    int n = (int)pts.size();
    Delaunay res;
    res.rep.resize(n);
    vector<int> order(n);
    for (int i = 0; i < n; ++i) order[i] = i;
    sort(order.begin(), order.end(), [&](int a, int b) { return pts[a] < pts[b] || (pts[a] == pts[b] && a < b); });
    vector<Pt> p;
    vector<int> id;   // id[k] = input index of the k-th distinct point
    for (int i : order) {
        if (!p.empty() && p.back() == pts[i]) {
            res.rep[i] = id.back();
            continue;
        }
        p.push_back(pts[i]);
        id.push_back(i);
        res.rep[i] = i;
    }
    int m = (int)p.size();
    if (m < 2) return res;

    delaunay_detail::QuadEdges q(p);
    q.nxt.reserve(4 * (3 * m)), q.org.reserve(4 * (3 * m));
    q.build(0, m - 1);

    int E = (int)q.dead.size();
    for (int k = 0; k < E; ++k)
        if (!q.dead[k]) {
            int a = id[q.org[4 * k]], b = id[q.org[4 * k + 2]];
            res.edges.push_back({min(a, b), max(a, b)});
        }
    // Every bounded face is a counter-clockwise 3-cycle of lnext; the outer face runs clockwise (or is a path).
    vector<char> seen(4 * E, 0);
    for (int k = 0; k < E; ++k) {
        if (q.dead[k]) continue;
        for (int e : {4 * k, 4 * k + 2}) {
            if (seen[e]) continue;
            int a = e, b = q.lnext(a), c = q.lnext(b);
            bool tri = q.lnext(c) == a;
            for (int f = e;;) {
                seen[f] = 1;
                f = q.lnext(f);
                if (f == e) break;
            }
            if (tri && orient(p[q.org[a]], p[q.org[b]], p[q.org[c]]) > 0)
                res.tris.push_back({id[q.org[a]], id[q.org[b]], id[q.org[c]]});
        }
    }
    return res;
}

struct DSU {
    vector<int> parent;
    explicit DSU(int n) : parent(n) { iota(parent.begin(), parent.end(), 0); }
    int find(int x) {
        while (parent[x] != x) x = parent[x] = parent[parent[x]];
        return x;
    }
    bool unite(int a, int b) {
        a = find(a), b = find(b);
        if (a == b) return false;
        parent[a] = b;
        return true;
    }
};

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<Pt> pts(n);
    for (auto &p : pts) scanf("%lld %lld", &p.x, &p.y);

    Delaunay d = delaunay(pts);
    vector<pair<ll, pair<int, int>>> cand;
    cand.reserve(d.edges.size() + n);
    for (int i = 0; i < n; ++i)
        if (d.rep[i] != i) cand.push_back({0, {i, d.rep[i]}});   // a duplicate costs nothing
    for (auto [a, b] : d.edges) {
        ll dx = pts[a].x - pts[b].x, dy = pts[a].y - pts[b].y;
        cand.push_back({dx * dx + dy * dy, {a, b}});
    }
    sort(cand.begin(), cand.end());

    DSU dsu(n);
    vector<pair<int, int>> tree;
    for (auto &[w, e] : cand)
        if (dsu.unite(e.first, e.second)) tree.push_back(e);
    for (auto [a, b] : tree) printf("%d %d\n", a, b);
    return 0;
}
