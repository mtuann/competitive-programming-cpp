// Template: planar point location, offline: the segment directly below each query point, and the face that contains it
// Signal: "roads meet only at junctions and cut the plane into regions; which region holds each of q points", "the first
//         segment hit when you go straight down from each point", "which region is each component nested in".
// Assumes: integer coordinates with |x|, |y| <= 10^9, segments with two different ends. Two segments never cross or overlap;
//          they may share end points. segments_below also allows an end that lies inside another segment. Subdivision: vertices
//          1..n (index 0 of `p` unused), edges 0..m-1 in input order, each used once, no vertex inside an edge; the
//          drawing may have several components, nested, and isolated vertices (ignored).
// Exposes: segments_below(segs, q) = for each query {seg, on}: on = the point lies on segment seg; otherwise seg is the first
//          segment hit by a ray straight down, -1 when there is none. With strict = true, segments through the point are skipped.
//          Subdivision(p, edges): .faces (the outer face 0 included), .left[2i] / .left[2i + 1] = the face above / below edge i
//          (left / right of a vertical edge), .area2[f] = twice the area of face f >= 1, holes subtracted;
//          .locate(q) = for each query its face, or -1 on an edge or a vertex.
// Complexity: O((m + q) log(m + q)) time, O(n + m + q) memory.
// Main trap: everything is ordered by (x, y), not by x alone, and at one point the order is remove, insert, query.
//            Queries with decimals: multiply ALL coordinates by the same power of ten (or 2 for halves) first.
// Demo input: n m, n lines x y, m lines u v, then k and k lines x y. Demo output: the face of each query (-1 = on the drawing).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/geometry/planar-point-location/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/geometry/planar-point-location/pointlocation/

#include <algorithm>
#include <iostream>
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
struct Hit {
    int seg;
    bool on;
};

// > 0: c is left of a -> b, which is "above" when a < b. At most 8 * 10^18 for |x|, |y| <= 10^9.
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

vector<Hit> segments_below(vector<Seg> s, const vector<Pt> &q, bool strict = false) {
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
    vector<Hit> res(q.size(), Hit{-1, false});
    int ended = -1;  // the last segment that was removed
    for (auto &[p, type, i] : ev) {
        if (type == REMOVE) {
            active.erase(where[i]);
            ended = i;
        } else if (type == INSERT) {
            where[i] = active.insert(i).first;
        } else {
            auto it = strict ? active.lower_bound(p) : active.upper_bound(p);
            if (it != active.begin()) {
                int e = *prev(it);
                res[i] = {e, cross(s[e].a, s[e].b, p) == 0};
            }
            if (!strict && !res[i].on && ended >= 0 && s[ended].b == p) res[i] = {ended, true};  // only right ends here
        }
    }
    return res;
}

struct Subdivision {
    int faces = 1;
    vector<Seg> s;
    vector<int> left;
    vector<ll> area2{0};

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
        vector<ll> area;                 // twice the signed area of each walk
        vector<pair<Pt, int>> outside;  // {smallest vertex, walk}: one walk around each component
        for (int b = 0; b < H; ++b) {
            if (walk[b] >= 0) continue;
            __int128 sum = 0;
            Pt low = p[from[b]];
            for (int h = b; walk[h] < 0; h = nxt[h]) {
                walk[h] = face.size();
                sum += (__int128)p[from[h]].x * p[from[h ^ 1]].y - (__int128)p[from[h]].y * p[from[h ^ 1]].x;
                low = min(low, p[from[h]]);
            }
            area.push_back((ll)sum);
            if (sum <= 0) outside.push_back({low, (int)face.size()});
            else area2.push_back((ll)sum);
            face.push_back(sum > 0 ? faces++ : 0);
        }
        sort(outside.begin(), outside.end());  // the walk below is then finished first
        vector<Pt> lows;
        for (auto &o : outside) lows.push_back(o.first);
        vector<Hit> below = segments_below(s, lows, true);
        for (int k = 0; k < (int)outside.size(); ++k) {
            int w = outside[k].second;
            if (below[k].seg >= 0) face[w] = face[walk[2 * below[k].seg]];
            if (face[w] > 0) area2[face[w]] += area[w];  // area[w] <= 0: a hole
        }
        for (int h = 0; h < H; ++h) left[h] = face[walk[h]];
    }

    vector<int> locate(const vector<Pt> &q) const {
        vector<int> res;
        for (const Hit &h : segments_below(s, q)) res.push_back(h.on ? -1 : h.seg < 0 ? 0 : left[2 * h.seg]);
        return res;
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m, k;
    if (!(cin >> n >> m)) return 0;
    vector<Pt> p(n + 1);
    for (int v = 1; v <= n; ++v) cin >> p[v].x >> p[v].y;
    vector<pair<int, int>> edges(m);
    for (auto &[u, v] : edges) cin >> u >> v;
    cin >> k;
    vector<Pt> q(k);
    for (auto &t : q) cin >> t.x >> t.y;
    for (int f : Subdivision(p, edges).locate(q)) cout << f << '\n';
    return 0;
}
