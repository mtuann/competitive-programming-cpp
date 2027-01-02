// Problem: 1402B - Roads
// Judge: Codeforces
// Source URL: https://codeforces.com/problemset/problem/1402/B
// Topic: geometry, sweep with the segments ordered from low to high (the structure behind planar point location)
// Idea: sweep the ends in (x, y) order. Between two neighboring active segments there is an empty region; remember the last city
//       seen on its border. A new segment starts inside one region: join its first end to that last city. The new road stays inside
//       the region, so it crosses nothing.
// Limits: 2 <= N <= 1e5, |x|, |y| <= 1e7, no two segments touch; 1.5 s, 256 MB.
//         O(N log N) time, O(N) memory; cross products at most 8e14.

#include <algorithm>
#include <cstdio>
#include <set>
#include <tuple>
#include <utility>
#include <vector>

using namespace std;

using ll = long long;

struct Pt {
    ll x, y;
    bool operator<(const Pt &o) const { return x != o.x ? x < o.x : y < o.y; }
};
ll cross(const Pt &a, const Pt &b, const Pt &c) { return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x); }

struct Seg {
    Pt a, b;  // a < b
};
struct LowToHigh {  // no common points, so one sign decides
    const vector<Seg> *s;
    bool operator()(int i, int j) const {
        const Seg &e = (*s)[i], &f = (*s)[j];
        if (f.a < e.a) return cross(f.a, f.b, e.a) < 0;
        return cross(e.a, e.b, f.a) > 0;
    }
};

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<Seg> s(n);
    vector<tuple<Pt, int, int>> ev;  // {point, 0 = end / 1 = start, segment}; all points differ
    for (int i = 0; i < n; ++i) {
        auto &[a, b] = s[i];
        scanf("%lld %lld %lld %lld", &a.x, &a.y, &b.x, &b.y);
        if (b < a) swap(a, b);
        ev.push_back({a, 1, i});
        ev.push_back({b, 0, i});
    }
    sort(ev.begin(), ev.end());

    set<int, LowToHigh> active(LowToHigh{&s});
    vector<set<int, LowToHigh>::iterator> where(n);
    vector<Pt> last(n + 1);  // last[e] = the latest city on the border of the region just above e; last[n]: below everything
    bool first = true;
    for (auto &[p, start, i] : ev) {
        if (start) where[i] = active.insert(i).first;
        int e = where[i] == active.begin() ? n : *prev(where[i]);
        if (start) {
            if (!first) printf("%lld %lld %lld %lld\n", p.x, p.y, last[e].x, last[e].y);
            first = false;
            last[i] = p;  // the region is cut in two, and p is on both borders
        } else {
            active.erase(where[i]);  // the regions below and above i become one
        }
        last[e] = p;
    }
    return 0;
}
