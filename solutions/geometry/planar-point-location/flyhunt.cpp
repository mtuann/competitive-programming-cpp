// Problem: 1848 - Fly Hunt
// Judge: Timus
// Source URL: https://acm.timus.ru/problem.aspx?space=1&num=1848&locale=en
// Topic: geometry, planar point location with closed regions (points on the border count)
// Idea: the marks have no common points, so at most one edge (or one vertex) decides for each fly: the edge through the fly or directly
//       below it. On an edge: killed by the owner. Otherwise the fly is inside the owner when the interior is above that edge; the
//       vertices are counter-clockwise, so the interior is above exactly the edges that are given from the smaller to the larger end.
// Limits: n <= 1e5 flies, at most 1e5 vertices, |x|, |y| <= 1e7; 2 s, 64 MB. O((n + v) log(n + v)) time, O(n + v) memory.
//         Cross products at most 8e14.

#include <algorithm>
#include <cstdio>
#include <set>
#include <tuple>
#include <utility>
#include <vector>

using namespace std;

using ll = long long;

struct Pt {
    int x, y;
    bool operator<(const Pt &o) const { return x != o.x ? x < o.x : y < o.y; }
    bool operator==(const Pt &o) const { return x == o.x && y == o.y; }
};
struct Seg {
    Pt a, b;  // a < b
    int owner;
    bool above;  // the interior of the owner is above the segment
};
ll cross(const Pt &a, const Pt &b, const Pt &c) { return ll(b.x - a.x) * (c.y - a.y) - ll(b.y - a.y) * (c.x - a.x); }

struct LowToHigh {
    using is_transparent = void;
    const vector<Seg> *s;
    bool operator()(int i, int j) const {
        const Seg &e = (*s)[i], &f = (*s)[j];
        if (f.a < e.a) {
            ll c = cross(f.a, f.b, e.a);
            return (c != 0 ? c : cross(f.a, f.b, e.b)) < 0;
        }
        ll c = cross(e.a, e.b, f.a);
        return (c != 0 ? c : cross(e.a, e.b, f.b)) > 0;
    }
    bool operator()(const Pt &q, int i) const { return cross((*s)[i].a, (*s)[i].b, q) < 0; }
    bool operator()(int i, const Pt &q) const { return cross((*s)[i].a, (*s)[i].b, q) > 0; }
};

int main() {
    int n, m;
    if (scanf("%d", &n) != 1) return 0;
    vector<Pt> fly(n);
    for (auto &f : fly) scanf("%d %d", &f.x, &f.y);
    scanf("%d", &m);
    vector<Seg> s;
    for (int i = 0; i < m; ++i) {
        int k;
        scanf("%d", &k);
        vector<Pt> v(k);
        for (auto &p : v) scanf("%d %d", &p.x, &p.y);
        for (int j = 0; j < k; ++j) {
            Pt a = v[j], b = v[(j + 1) % k];
            if (a < b) s.push_back({a, b, i, true});
            else s.push_back({b, a, i, false});
        }
    }
    vector<tuple<Pt, int, int>> ev;  // at one point: 0 = remove, 1 = insert, 2 = fly
    for (int i = 0; i < (int)s.size(); ++i) ev.push_back({s[i].b, 0, i}), ev.push_back({s[i].a, 1, i});
    for (int i = 0; i < n; ++i) ev.push_back({fly[i], 2, i});
    sort(ev.begin(), ev.end());

    set<int, LowToHigh> active(LowToHigh{&s});
    vector<set<int, LowToHigh>::iterator> where(s.size());
    vector<int> killed(m, 0);
    int ended = -1;  // the last segment that was removed
    for (auto &[p, type, i] : ev) {
        if (type == 0) active.erase(where[i]), ended = i;
        else if (type == 1) where[i] = active.insert(i).first;
        else if (ended >= 0 && s[ended].b == p) ++killed[s[ended].owner];  // the fly sits on a vertex
        else if (auto it = active.upper_bound(p); it != active.begin()) {
            const Seg &e = s[*prev(it)];
            if (e.above || cross(e.a, e.b, p) == 0) ++killed[e.owner];
        }
    }
    for (int c : killed) printf("%d\n", c);
    return 0;
}
