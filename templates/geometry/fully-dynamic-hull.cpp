// Template: fully dynamic convex hull (Overmars - van Leeuwen idea: a segment tree over x that stores bridges)
// Signal: points are inserted AND deleted online, and you need "is q inside the hull?", "the largest A x + B y" or
//         the list of corners at any moment; insert-only or delete-only tasks have a much shorter solution.
// Assumes: integer coordinates with |x|, |y| <= 10^9; every x-coordinate that will ever be used is given to the
//          constructor (any order, duplicates fine); leaves are 0-based ranks of x. Duplicate points are counted:
//          each erase removes one copy, and the copy must be present.
// Exposes: DynamicHull(xs), insert(x, y), erase(x, y), contains(x, y) (border included),
//          max_dot(A, B) (set not empty, |A|, |B| <= 10^9), upper() and lower() = strict corners from left to right.
// Complexity: O(log^2 n) per insert / erase, O(log n) per contains / max_dot, O(h log n) to list h corners; O(n) memory.
// Main trap: the bridge search. Ties must go the way the proof says (>= in the two cross tests), and the last case
//            compares heights at the border between the two halves, not at the query point or at the bridge ends.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/geometry/dynamic-convex-hull/

#include <algorithm>
#include <cassert>
#include <iostream>
#include <set>
#include <vector>

using namespace std;

using ll = long long;

struct Point {
    ll x, y;
    bool operator==(const Point& o) const { return x == o.x && y == o.y; }
};

// cross(b - a, c - a): > 0 left turn, < 0 right turn, 0 collinear. Exact in long long for |x|, |y| <= 10^9.
ll cross(const Point& a, const Point& b, const Point& c) {
    return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}

// Is the line c d at least as high as the line a b at abscissa m? (a.x < b.x, c.x < d.x)
bool second_line_higher(const Point& a, const Point& b, const Point& c, const Point& d, ll m) {
    ll p = b.x - a.x, q = d.x - c.x;
    __int128 f = (__int128)a.y * p + (__int128)(b.y - a.y) * (m - a.x);  // p * height of a b
    __int128 g = (__int128)c.y * q + (__int128)(d.y - c.y) * (m - c.x);  // q * height of c d
    return g * p >= f * q;
}

struct UpperHullTree {
    // A node with one child that has points is a copy of that child, so every inner node has two non-empty sides.
    struct Node {
        Point a, b;             // the bridge: a on the left part, b on the right part; a leaf has a == b
        int l = -1, r = -1;     // children; -1, -1 for a leaf (one x with its highest point)
        bool used = false;      // false: no point below this node
        bool leaf() const { return l < 0; }
    };
    vector<ll> xs;              // sorted distinct x
    vector<multiset<ll>> ys;    // all y stored at each x
    vector<Node> t;

    explicit UpperHullTree(vector<ll> all) : xs(all) {
        sort(xs.begin(), xs.end());
        xs.erase(unique(xs.begin(), xs.end()), xs.end());
        ys.resize(xs.size());
        t.resize(4 * xs.size() + 4);
    }

    // The bridge of two non-empty nodes u (left) and v (right); m = the largest x of the left half.
    pair<Point, Point> bridge(int u, int v, ll m) const {
        while (!t[u].leaf() || !t[v].leaf()) {
            const Point &a = t[u].a, &b = t[u].b, &c = t[v].a, &d = t[v].b;
            if (!t[u].leaf() && cross(a, b, c) >= 0) u = t[u].l;       // 1: c on or above the line a b
            else if (!t[v].leaf() && cross(b, c, d) >= 0) v = t[v].r;  // 2: b on or above the line c d
            else if (t[u].leaf()) v = t[v].l;                          // 3: the left end is known
            else if (t[v].leaf()) u = t[u].r;                          // 4: the right end is known
            else if (second_line_higher(a, b, c, d, m)) v = t[v].l;    // 5: the lines cross in the right half
            else u = t[u].r;                                           // 6: the lines cross in the left half
        }
        return {t[u].a, t[v].a};
    }

    void pull(int u, ll m) {
        int l = 2 * u, r = 2 * u + 1;
        if (!t[l].used || !t[r].used) {
            t[u] = t[l].used ? t[l] : t[r];
            return;
        }
        auto [a, b] = bridge(l, r, m);
        t[u] = {a, b, l, r, true};
    }

    void update(int u, int lo, int hi, int i) {
        if (lo == hi) {
            t[u] = Node();
            if (!ys[i].empty()) t[u].a = t[u].b = {xs[i], *ys[i].rbegin()}, t[u].used = true;
            return;
        }
        int mid = (lo + hi) / 2;
        if (i <= mid) update(2 * u, lo, mid, i);
        else update(2 * u + 1, mid + 1, hi, i);
        pull(u, xs[mid]);
    }

    void change(ll x, ll y, bool add) {
        int i = lower_bound(xs.begin(), xs.end(), x) - xs.begin();
        assert(i < (int)xs.size() && xs[i] == x);
        ll old_top = ys[i].empty() ? 0 : *ys[i].rbegin();
        bool was = !ys[i].empty();
        if (add) ys[i].insert(y);
        else {
            auto it = ys[i].find(y);
            assert(it != ys[i].end());
            ys[i].erase(it);
        }
        if (was && !ys[i].empty() && *ys[i].rbegin() == old_top) return;  // the highest point stays
        update(1, 0, (int)xs.size() - 1, i);
    }

    bool empty() const { return !t[1].used; }

    // Is (x, y) on or below the chain, with x inside its x-range?
    bool covers(ll x, ll y) const {
        if (empty()) return false;
        int u = 1;
        while (!t[u].leaf()) {
            const Point &a = t[u].a, &b = t[u].b;
            if (x <= a.x) u = t[u].l;
            else if (x >= b.x) u = t[u].r;
            else return cross(a, b, {x, y}) <= 0;  // below the bridge itself
        }
        return t[u].a.x == x && y <= t[u].a.y;
    }

    // The largest A x + B y over all points; needs B >= 0.
    __int128 max_dot(ll A, ll B) const {
        auto f = [&](const Point& p) { return (__int128)A * p.x + (__int128)B * p.y; };
        int u = 1;
        while (!t[u].leaf()) u = f(t[u].a) >= f(t[u].b) ? t[u].l : t[u].r;
        return f(t[u].a);
    }

    // Appends the corners of node u with lo <= x <= hi.
    void list(int u, ll lo, ll hi, vector<Point>& out) const {
        if (t[u].leaf()) {
            if (lo <= t[u].a.x && t[u].a.x <= hi) out.push_back(t[u].a);
            return;
        }
        if (lo <= t[u].a.x) list(t[u].l, lo, min(hi, t[u].a.x), out);
        if (t[u].b.x <= hi) list(t[u].r, max(lo, t[u].b.x), hi, out);
    }
    vector<Point> corners() const {
        vector<Point> out;
        if (!empty()) list(1, xs.front(), xs.back(), out);
        return out;
    }
};

struct DynamicHull {
    UpperHullTree up, down;  // down stores (x, -y)

    explicit DynamicHull(const vector<ll>& xs) : up(xs), down(xs) {}
    void insert(ll x, ll y) { up.change(x, y, true), down.change(x, -y, true); }
    void erase(ll x, ll y) { up.change(x, y, false), down.change(x, -y, false); }
    bool contains(ll x, ll y) const { return up.covers(x, y) && down.covers(x, -y); }
    __int128 max_dot(ll A, ll B) const { return B >= 0 ? up.max_dot(A, B) : down.max_dot(A, -B); }
    vector<Point> upper() const { return up.corners(); }
    vector<Point> lower() const {
        vector<Point> h = down.corners();
        for (Point& p : h) p.y = -p.y;
        return h;
    }
};

int main() {
    DynamicHull hull({0, 2, 4, 4});
    hull.insert(0, 0), hull.insert(4, 0), hull.insert(2, 5), hull.insert(4, 1);
    cout << hull.contains(2, 4) << ' ' << (ll)hull.max_dot(0, 1) << '\n';  // 1 5
    hull.erase(2, 5);
    cout << hull.contains(2, 4) << ' ' << (ll)hull.max_dot(0, 1) << '\n';  // 0 1
    for (const Point& p : hull.upper()) cout << p.x << ' ' << p.y << '\n';  // 0 0, then 4 1
    return 0;
}
