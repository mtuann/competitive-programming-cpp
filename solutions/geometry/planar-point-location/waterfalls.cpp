// Problem: 833 - Water Falls
// Judge: UVa
// Source URL: https://onlinejudge.org/external/8/833.pdf
// Topic: geometry, vertical ray shooting: the segment directly below a point, offline
// Idea: water on a segment runs to its lower end and falls again. So ask "which segment is directly below" once for every source and
//       once for every lower end; the answers for the segments follow from the lowest to the highest.
// Limits: none are given in the statement; 3 s. O((NP + NS) log(NP + NS)) per case, O(NP + NS) memory. The kit goes to
//         NP = NS = 1e5 and |x|, |y| <= 1e9, where a cross product is at most 8e18.

#include <algorithm>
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
};
struct Seg {
    Pt a, b;
};
ll cross(const Pt &a, const Pt &b, const Pt &c) { return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x); }

struct LowToHigh {
    using is_transparent = void;
    const vector<Seg> *s;
    bool operator()(int i, int j) const {
        const Seg &e = (*s)[i], &f = (*s)[j];
        if (f.a < e.a) return cross(f.a, f.b, e.a) < 0;
        return cross(e.a, e.b, f.a) > 0;
    }
    bool operator()(int i, const Pt &q) const { return cross((*s)[i].a, (*s)[i].b, q) > 0; }
    bool operator()(const Pt &q, int i) const { return cross((*s)[i].a, (*s)[i].b, q) < 0; }
};

// The segment strictly below each point, or -1; every segment has a < b.
vector<int> strictly_below(const vector<Seg> &s, const vector<Pt> &q) {
    vector<tuple<Pt, int, int>> ev;  // at one point: 0 = remove, 1 = insert, 2 = query
    for (int i = 0; i < (int)s.size(); ++i) ev.push_back({s[i].b, 0, i}), ev.push_back({s[i].a, 1, i});
    for (int i = 0; i < (int)q.size(); ++i) ev.push_back({q[i], 2, i});
    sort(ev.begin(), ev.end());
    set<int, LowToHigh> active(LowToHigh{&s});
    vector<set<int, LowToHigh>::iterator> where(s.size());
    vector<int> res(q.size(), -1);
    for (auto &[p, type, i] : ev) {
        if (type == 0) active.erase(where[i]);
        else if (type == 1) where[i] = active.insert(i).first;
        else if (auto it = active.lower_bound(p); it != active.begin()) res[i] = *prev(it);
    }
    return res;
}

int main() {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    for (int tc = 0; tc < t; ++tc) {
        int n, m;
        if (scanf("%d", &n) != 1) return 0;
        vector<Seg> s(n);
        vector<Pt> ask(n);  // the lower end of each segment, then the sources
        for (int i = 0; i < n; ++i) {
            scanf("%lld %lld %lld %lld", &s[i].a.x, &s[i].a.y, &s[i].b.x, &s[i].b.y);
            if (s[i].b < s[i].a) swap(s[i].a, s[i].b);
            ask[i] = s[i].a.y < s[i].b.y ? s[i].a : s[i].b;
        }
        if (scanf("%d", &m) != 1) return 0;
        ask.resize(n + m);
        for (int i = n; i < n + m; ++i) scanf("%lld %lld", &ask[i].x, &ask[i].y);

        vector<int> next = strictly_below(s, ask), order(n);
        iota(order.begin(), order.end(), 0);
        sort(order.begin(), order.end(), [&](int i, int j) { return ask[i].y < ask[j].y; });
        vector<ll> ground(n);  // where the water on segment i reaches the ground
        for (int i : order) ground[i] = next[i] < 0 ? ask[i].x : ground[next[i]];
        if (tc) printf("\n");
        for (int i = n; i < n + m; ++i) printf("%lld\n", next[i] < 0 ? ask[i].x : ground[next[i]]);
    }
    return 0;
}
