// Problem: P2479 [SDOI2010] 捉迷藏 (Hide and Seek)
// Judge: Luogu
// Source URL: https://www.luogu.com.cn/problem/P2479
// Topic: data structures, k-d tree (nearest neighbor of every point, Manhattan distance)
// Idea: for each point, (farthest distance) - (nearest distance to another point), minimized over the points.
// The farthest Manhattan distance comes from the extremes of x + y and x - y; the nearest one from a k-d tree
// with bounding boxes, skipping the query point itself.
// Limits: 2 <= N <= 1e5, 0 <= X, Y <= 1e9, points distinct; build O(N log N), queries fast in practice.

#include <algorithm>
#include <cstdio>
#include <vector>

using namespace std;

using ll = long long;

struct Point {
    ll x, y;
};
struct Box {
    ll x0, x1, y0, y1;
};

vector<Point> p;                                      // p[m] is the point of tree node m = (l + r) / 2
vector<Box> t;

void build(int l, int r) {
    if (l >= r) return;
    int m = (l + r) / 2;
    Box b = {p[l].x, p[l].x, p[l].y, p[l].y};
    for (int i = l; i < r; ++i) {
        b.x0 = min(b.x0, p[i].x), b.x1 = max(b.x1, p[i].x);
        b.y0 = min(b.y0, p[i].y), b.y1 = max(b.y1, p[i].y);
    }
    t[m] = b;
    bool by_y = b.y1 - b.y0 > b.x1 - b.x0;            // split the wider side: only nearest-point queries here
    nth_element(p.begin() + l, p.begin() + m, p.begin() + r,
                [&](const Point& a, const Point& c) { return by_y ? a.y < c.y : a.x < c.x; });
    build(l, m);
    build(m + 1, r);
}

ll box_near(int m, const Point& q) {
    return max({t[m].x0 - q.x, q.x - t[m].x1, 0LL}) + max({t[m].y0 - q.y, q.y - t[m].y1, 0LL});
}

void nearest(int l, int r, int self, ll& best) {      // l < r; self = index of the query point in p
    int m = (l + r) / 2;
    const Point& q = p[self];
    if (m != self) best = min(best, llabs(p[m].x - q.x) + llabs(p[m].y - q.y));
    int cl[2] = {l, m + 1}, cr[2] = {m, r};
    ll bound[2] = {best, best};                       // an empty child is never visited
    for (int c : {0, 1}) if (cl[c] < cr[c]) bound[c] = box_near((cl[c] + cr[c]) / 2, q);
    int first = bound[1] < bound[0];                  // the closer box first
    for (int c : {first, 1 - first})
        if (cl[c] < cr[c] && bound[c] < best) nearest(cl[c], cr[c], self, best);
}

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    p.resize(n), t.resize(n);
    const ll INF = 4e18;
    ll s0 = INF, s1 = -INF, d0 = INF, d1 = -INF;      // extremes of x + y and x - y
    for (auto& q : p) {
        scanf("%lld %lld", &q.x, &q.y);
        s0 = min(s0, q.x + q.y), s1 = max(s1, q.x + q.y);
        d0 = min(d0, q.x - q.y), d1 = max(d1, q.x - q.y);
    }
    build(0, n);
    ll ans = INF;
    for (int i = 0; i < n; ++i) {
        ll s = p[i].x + p[i].y, d = p[i].x - p[i].y, near = INF;
        ll far = max({s - s0, s1 - s, d - d0, d1 - d});
        nearest(0, n, i, near);
        ans = min(ans, far - near);
    }
    printf("%lld\n", ans);
    return 0;
}
