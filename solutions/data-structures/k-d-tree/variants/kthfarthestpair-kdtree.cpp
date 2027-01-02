// Problem: P4357 [CQOI2016] K 远点对 (K-th Farthest Pair)
// Judge: Luogu
// Source URL: https://www.luogu.com.cn/problem/P4357
// Topic: data structures, k-d tree (k farthest pairs, branch and bound with one shared heap)
// Idea: keep the K largest squared distances found so far in a min-heap. For every point search the k-d tree for
// partners at later tree positions (so each pair is seen once) and skip a box whose farthest corner does not beat the
// top of the heap.
// Second approach, not the main one: the search has no worst-case bound. It passes the ten official tests of Luogu but
// exceeds the time limit on one added test, and points in a small cluster with points on an arc around it make it open
// almost every box. The exact method (convex hull and calipers, K times) is in ../kthfarthestpair.cpp.
// Limits: N <= 1e5, K <= 100, 0 <= X, Y < 2^31: a squared distance is at most 2 (2^31 - 1)^2 < 2^63. 3 s.

#include <algorithm>
#include <cstdio>
#include <functional>
#include <queue>
#include <vector>

using namespace std;

using ll = long long;

struct Point {
    ll x, y;
};
struct Box {
    ll x0, x1, y0, y1;
};
vector<Point> p;
vector<Box> t;
priority_queue<ll, vector<ll>, greater<ll>> heap;     // always K values; starts with K times -1

void build(int l, int r) {
    if (l >= r) return;
    int m = (l + r) / 2;
    Box b = {p[l].x, p[l].x, p[l].y, p[l].y};
    for (int i = l; i < r; ++i) {
        b.x0 = min(b.x0, p[i].x), b.x1 = max(b.x1, p[i].x);
        b.y0 = min(b.y0, p[i].y), b.y1 = max(b.y1, p[i].y);
    }
    t[m] = b;
    bool by_y = b.y1 - b.y0 > b.x1 - b.x0;
    nth_element(p.begin() + l, p.begin() + m, p.begin() + r,
                [&](const Point& a, const Point& c) { return by_y ? a.y < c.y : a.x < c.x; });
    build(l, m);
    build(m + 1, r);
}

ll box_far(int m, const Point& q) {
    ll dx = max(q.x - t[m].x0, t[m].x1 - q.x), dy = max(q.y - t[m].y0, t[m].y1 - q.y);
    return dx * dx + dy * dy;
}

void search(int l, int r, int self) {                 // l < r
    int m = (l + r) / 2;
    const Point& q = p[self];
    if (m > self) {
        ll d = (p[m].x - q.x) * (p[m].x - q.x) + (p[m].y - q.y) * (p[m].y - q.y);
        if (d > heap.top()) heap.pop(), heap.push(d);
    }
    int cl[2] = {l, m + 1}, cr[2] = {m, r};
    ll bound[2] = {-2, -2};                           // -2: nothing to find (empty, or only positions <= self)
    for (int c : {0, 1}) if (cl[c] < cr[c] && cr[c] - 1 > self) bound[c] = box_far((cl[c] + cr[c]) / 2, q);
    int first = bound[1] > bound[0];                  // the farther box first
    for (int c : {first, 1 - first})
        if (bound[c] > heap.top()) search(cl[c], cr[c], self);
}

int main() {
    int n, k;
    if (scanf("%d %d", &n, &k) != 2) return 0;
    p.resize(n), t.resize(n);
    for (auto& q : p) scanf("%lld %lld", &q.x, &q.y);
    build(0, n);
    for (int i = 0; i < k; ++i) heap.push(-1);
    for (int i = 0; i < n; ++i) search(0, n, i);
    printf("%lld\n", heap.top());
    return 0;
}
