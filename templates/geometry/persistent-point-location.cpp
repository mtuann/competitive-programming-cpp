// Template: planar point location, online: a persistent treap of the segments, one version per vertex of the drawing
// Signal: "which segment is directly below this point / which region holds it", and each query depends on the previous answer.
// Assumes: integer coordinates with |x|, |y| <= 10^9, segments with two different ends, indexed 0..m-1. Two segments never cross
//          or overlap; they may share end points, and an end may lie inside another segment.
// Exposes: PointLocator loc(segs); loc.below(q) = {seg, on}: on = q lies on segment seg; otherwise seg is the first segment hit by
//          a ray straight down from q, -1 when there is none. The face is then the face above that segment.
// Complexity: build expected O(m log m) time and memory (path copying); a query expected O(log m).
// Main trap: a changed node must be copied, never edited: old versions still use it. Node 0 is the empty tree.
// Demo input: m, m lines x1 y1 x2 y2, k, k lines x y. Demo output: for each query "seg on".
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/geometry/planar-point-location/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/geometry/planar-point-location/pointlocation/

#include <algorithm>
#include <iostream>
#include <random>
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
ll cross(const Pt &a, const Pt &b, const Pt &c) { return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x); }

class PointLocator {
    struct Node {
        int l, r, seg;
        unsigned pri;
    };
    vector<Seg> s;
    vector<Node> t{{0, 0, -1, 0}};
    vector<Pt> at;            // the distinct end points, sorted: version k is valid from at[k] to just before at[k + 1]
    vector<int> root, ended;  // ended[k]: a segment whose larger end is at[k], or -1

    bool lower(int i, int j) const {  // active segment i is below active segment j
        const Seg &e = s[i], &f = s[j];
        if (f.a < e.a) {
            ll c = cross(f.a, f.b, e.a);
            return (c != 0 ? c : cross(f.a, f.b, e.b)) < 0;
        }
        ll c = cross(e.a, e.b, f.a);
        return (c != 0 ? c : cross(e.a, e.b, f.b)) > 0;
    }
    int copy(int u, int l, int r) {
        t.push_back({l, r, t[u].seg, t[u].pri});
        return (int)t.size() - 1;
    }
    pair<int, int> split(int u, int i) {  // {segments below i, the others}
        if (!u) return {0, 0};
        int l = t[u].l, r = t[u].r;
        if (lower(t[u].seg, i)) {
            auto [a, b] = split(r, i);
            return {copy(u, l, a), b};
        }
        auto [a, b] = split(l, i);
        return {a, copy(u, b, r)};
    }
    int merge(int a, int b) {
        if (!a || !b) return a + b;
        if (t[a].pri > t[b].pri) {
            int r = merge(t[a].r, b);
            return copy(a, t[a].l, r);
        }
        int l = merge(a, t[b].l);
        return copy(b, l, t[b].r);
    }
    int insert(int u, int i, unsigned pri) {
        if (!u || t[u].pri < pri) {
            auto [a, b] = split(u, i);
            t.push_back({a, b, i, pri});
            return (int)t.size() - 1;
        }
        int l = t[u].l, r = t[u].r;
        if (lower(t[u].seg, i)) r = insert(r, i, pri);
        else l = insert(l, i, pri);
        return copy(u, l, r);
    }
    int erase(int u, int i) {
        int l = t[u].l, r = t[u].r;
        if (t[u].seg == i) return merge(l, r);
        if (lower(t[u].seg, i)) r = erase(r, i);
        else l = erase(l, i);
        return copy(u, l, r);
    }

public:
    PointLocator(vector<Seg> segs) : s(std::move(segs)) {
        vector<tuple<Pt, int, int>> ev;  // at one point: first remove (0), then insert (1)
        for (int i = 0; i < (int)s.size(); ++i) {
            if (s[i].b < s[i].a) swap(s[i].a, s[i].b);
            ev.push_back({s[i].a, 1, i});
            ev.push_back({s[i].b, 0, i});
        }
        sort(ev.begin(), ev.end());
        mt19937 rng(712367);
        int now = 0;
        for (auto &[p, type, i] : ev) {
            if (at.empty() || !(at.back() == p)) at.push_back(p), root.push_back(now), ended.push_back(-1);
            if (type == 0) now = erase(now, i), ended.back() = i;
            else now = insert(now, i, rng());
            root.back() = now;
        }
    }
    Hit below(const Pt &q) const {
        int k = int(upper_bound(at.begin(), at.end(), q) - at.begin()) - 1;
        if (k < 0) return {-1, false};
        if (at[k] == q && ended[k] >= 0) return {ended[k], true};
        int best = -1;
        for (int u = root[k]; u;) {
            if (cross(s[t[u].seg].a, s[t[u].seg].b, q) >= 0) best = t[u].seg, u = t[u].r;  // on or below q: try higher
            else u = t[u].l;
        }
        return {best, best >= 0 && cross(s[best].a, s[best].b, q) == 0};
    }
    size_t nodes() const { return t.size() - 1; }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int m, k;
    if (!(cin >> m)) return 0;
    vector<Seg> s(m);
    for (auto &e : s) cin >> e.a.x >> e.a.y >> e.b.x >> e.b.y;
    PointLocator loc(s);
    cin >> k;
    while (k--) {
        Pt q;
        cin >> q.x >> q.y;
        Hit h = loc.below(q);
        cout << h.seg << ' ' << h.on << '\n';
    }
    return 0;
}
