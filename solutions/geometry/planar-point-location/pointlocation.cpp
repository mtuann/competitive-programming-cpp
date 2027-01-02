// Problem: 12310 - Point Location
// Judge: UVa
// Source URL: https://onlinejudge.org/external/123/12310.pdf
// Topic: geometry, planar point location: trace the faces, then one sweep for all labels and queries
// Idea: split every edge into two half-edges and walk around the faces. Sweep the plane in (x, y) order with the active edges in a
//       set ordered from low to high: the face of a point is the face above the edge directly below it. A query prints the label
//       that lies in the same face. The sample has a component that floats inside a face, so each component is located too.
// Limits: at most 10 cases, n <= 1e4, m <= 3e4, p <= 2e4, q <= 1e5, |coordinates| <= 1e6. O((m + p + q) log) per case; 2 s.
//         Labels and queries are real, at least 1e-4 away from every edge: all coordinates are multiplied by 1e5 and rounded, which
//         moves a point by less than 1e-5. Then everything is exact; cross products reach 8e22, so they need __int128.

#include <algorithm>
#include <cmath>
#include <cstdio>
#include <set>
#include <tuple>
#include <utility>
#include <vector>

using namespace std;

using ll = long long;
using wide = __int128;

struct Pt {
    ll x, y;
    bool operator<(const Pt &o) const { return x != o.x ? x < o.x : y < o.y; }
    bool operator==(const Pt &o) const { return x == o.x && y == o.y; }
};
struct Seg {
    Pt a, b;
};

// > 0: c is left of a -> b, which is "above" when a < b.
wide cross(const Pt &a, const Pt &b, const Pt &c) { return (wide)(b.x - a.x) * (c.y - a.y) - (wide)(b.y - a.y) * (c.x - a.x); }

struct LowToHigh {  // order of the active segments on the sweep line; every segment has a < b
    using is_transparent = void;
    const vector<Seg> *s;
    bool operator()(int i, int j) const {  // segment i is below segment j
        const Seg &e = (*s)[i], &f = (*s)[j];
        if (f.a < e.a) {  // e starts later: look at e from f
            wide c = cross(f.a, f.b, e.a);
            return (c != 0 ? c : cross(f.a, f.b, e.b)) < 0;
        }
        wide c = cross(e.a, e.b, f.a);
        return (c != 0 ? c : cross(e.a, e.b, f.b)) > 0;
    }
    bool operator()(int i, const Pt &q) const { return cross((*s)[i].a, (*s)[i].b, q) > 0; }
    bool operator()(const Pt &q, int i) const { return cross((*s)[i].a, (*s)[i].b, q) < 0; }
};

// For each query point: the first segment straight down from it, not counting segments through the point; -1 when there is none.
vector<int> segments_below(const vector<Seg> &s, const vector<Pt> &q) {
    enum { REMOVE, INSERT, QUERY };  // the order at one point
    vector<tuple<Pt, int, int>> ev;
    for (int i = 0; i < (int)s.size(); ++i) {
        ev.push_back({s[i].a, INSERT, i});
        ev.push_back({s[i].b, REMOVE, i});
    }
    for (int i = 0; i < (int)q.size(); ++i) ev.push_back({q[i], QUERY, i});
    sort(ev.begin(), ev.end());
    set<int, LowToHigh> active(LowToHigh{&s});
    vector<set<int, LowToHigh>::iterator> where(s.size());
    vector<int> res(q.size(), -1);
    for (auto &[p, type, i] : ev) {
        if (type == REMOVE) active.erase(where[i]);
        else if (type == INSERT) where[i] = active.insert(i).first;
        else if (auto it = active.lower_bound(p); it != active.begin()) res[i] = *prev(it);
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
        vector<int> face;                // of each walk
        vector<pair<Pt, int>> outside;  // {smallest vertex, walk}: one walk around each component
        for (int b = 0; b < H; ++b) {
            if (walk[b] >= 0) continue;
            wide sum = 0;  // twice the signed area
            Pt low = p[from[b]];
            for (int h = b; walk[h] < 0; h = nxt[h]) {
                walk[h] = face.size();
                sum += cross({0, 0}, p[from[h]], p[from[h ^ 1]]);
                low = min(low, p[from[h]]);
            }
            if (sum <= 0) outside.push_back({low, (int)face.size()});
            face.push_back(sum > 0 ? faces++ : 0);
        }
        sort(outside.begin(), outside.end());  // the walk below is then finished first
        vector<Pt> lows;
        for (auto &o : outside) lows.push_back(o.first);
        vector<int> below = segments_below(s, lows);
        for (int k = 0; k < (int)outside.size(); ++k) {
            int w = outside[k].second;
            if (below[k] >= 0) face[w] = face[walk[2 * below[k]]];
        }
        for (int h = 0; h < H; ++h) left[h] = face[walk[h]];
    }

    vector<int> locate(const vector<Pt> &q) const {  // no query point is on the drawing
        vector<int> res;
        for (int e : segments_below(s, q)) res.push_back(e < 0 ? 0 : left[2 * e]);
        return res;
    }
};

Pt read_point() {
    double x, y;
    if (scanf("%lf %lf", &x, &y) != 2) return {0, 0};
    return {llround(x * 100000), llround(y * 100000)};
}

int main() {
    int n, m, k, q;
    while (scanf("%d %d %d %d", &n, &m, &k, &q) == 4 && n + m + k + q > 0) {
        vector<Pt> p(n + 1), pts(k + q);  // pts: the k labels, then the q queries
        for (int v = 1; v <= n; ++v) p[v] = read_point();
        vector<pair<int, int>> edges(m);
        for (auto &[u, v] : edges) scanf("%d %d", &u, &v);
        for (auto &t : pts) t = read_point();

        Subdivision d(p, edges);
        vector<int> face = d.locate(pts), label(d.faces, 0);
        for (int i = 0; i < k; ++i) label[face[i]] = i + 1;
        for (int i = k; i < k + q; ++i) printf("%d\n", label[face[i]]);
    }
    return 0;
}
