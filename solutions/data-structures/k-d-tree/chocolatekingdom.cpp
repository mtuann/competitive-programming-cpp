// Problem: P4475 巧克力王国 (Chocolate Kingdom)
// Judge: Luogu
// Source URL: https://www.luogu.com.cn/problem/P4475
// Topic: data structures, k-d tree (sum over a half-plane a x + b y < c)
// Idea: a x + b y is linear, so over a bounding box it is smallest and largest at corners. A box whose largest value
// is below c is taken whole, a box whose smallest value is at least c is skipped, the others are opened.
// Limits: n, m <= 5e4, |a|, |b|, |x|, |y| <= 1e9 (values up to 2e18 fit in long long), random data, 2.5 s. On random
// points a query opens O(sqrt n) boxes on average; in the worst case a line can cut every box, O(n).

#include <algorithm>
#include <cstdio>
#include <vector>

using namespace std;

using ll = long long;

struct Point {
    ll x, y, h;
};
struct Node {
    ll x0, x1, y0, y1, sum;
};
vector<Point> p;
vector<Node> t;

void build(int l, int r, int axis) {
    if (l >= r) return;
    int m = (l + r) / 2;
    Node b = {p[l].x, p[l].x, p[l].y, p[l].y, 0};
    for (int i = l; i < r; ++i) {
        b.x0 = min(b.x0, p[i].x), b.x1 = max(b.x1, p[i].x);
        b.y0 = min(b.y0, p[i].y), b.y1 = max(b.y1, p[i].y);
        b.sum += p[i].h;
    }
    t[m] = b;
    nth_element(p.begin() + l, p.begin() + m, p.begin() + r,
                [&](const Point& u, const Point& v) { return axis ? u.y < v.y : u.x < v.x; });
    build(l, m, !axis);
    build(m + 1, r, !axis);
}

ll a, b, c;
ll sum(int l, int r) {
    if (l >= r) return 0;
    int m = (l + r) / 2;
    const Node& u = t[m];
    ll lo = min(a * u.x0, a * u.x1) + min(b * u.y0, b * u.y1);
    ll hi = max(a * u.x0, a * u.x1) + max(b * u.y0, b * u.y1);
    if (hi < c) return u.sum;
    if (lo >= c) return 0;
    return (a * p[m].x + b * p[m].y < c ? p[m].h : 0) + sum(l, m) + sum(m + 1, r);
}

int main() {
    int n, m;
    if (scanf("%d %d", &n, &m) != 2) return 0;
    p.resize(n), t.resize(n);
    for (auto& q : p) scanf("%lld %lld %lld", &q.x, &q.y, &q.h);
    build(0, n, 0);
    while (m--) {
        scanf("%lld %lld %lld", &a, &b, &c);
        printf("%lld\n", sum(0, n));
    }
    return 0;
}
