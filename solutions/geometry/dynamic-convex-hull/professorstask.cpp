// Problem: 70D - Professor's task
// Judge: Codeforces
// Source URL: https://codeforces.com/problemset/problem/70/D
// Topic: geometry, dynamic convex hull (insert-only)
// Idea: keep the upper chain and the lower chain as maps x -> y. A new point on or below the upper chain changes
// nothing there; otherwise it becomes a corner and erases the neighbors that no longer make a strict right turn.
// The lower chain is the upper chain of the points (x, -y). Each point is erased at most once per chain.
// Limits: 4 <= q <= 1e5, |x|, |y| <= 1e6; cross products are below 2^63; amortized O(log q) per query.

#include <cstdio>
#include <iterator>
#include <map>

using namespace std;

using ll = long long;

ll cross(ll ax, ll ay, ll bx, ll by, ll cx, ll cy) { return (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); }

struct UpperHull {
    map<ll, ll> h;  // corners from left to right, strict right turns

    bool covers(ll x, ll y) const {
        auto r = h.lower_bound(x);
        if (r == h.end()) return false;
        if (r->first == x) return y <= r->second;
        if (r == h.begin()) return false;
        auto l = prev(r);
        return cross(l->first, l->second, r->first, r->second, x, y) <= 0;
    }

    bool useless(map<ll, ll>::iterator b) const {
        if (b == h.begin() || next(b) == h.end()) return false;
        auto a = prev(b), c = next(b);
        return cross(a->first, a->second, b->first, b->second, c->first, c->second) >= 0;
    }

    void add(ll x, ll y) {
        if (covers(x, y)) return;
        h[x] = y;  // replaces a lower point with the same x
        auto it = h.find(x);
        while (next(it) != h.end() && useless(next(it))) h.erase(next(it));
        while (it != h.begin() && useless(prev(it))) h.erase(prev(it));
    }
};

int main() {
    int q;
    if (scanf("%d", &q) != 1) return 0;
    UpperHull up, down;  // down holds (x, -y)
    while (q--) {
        int t;
        ll x, y;
        scanf("%d %lld %lld", &t, &x, &y);
        if (t == 1) up.add(x, y), down.add(x, -y);
        else puts(up.covers(x, y) && down.covers(x, -y) ? "YES" : "NO");
    }
    return 0;
}
