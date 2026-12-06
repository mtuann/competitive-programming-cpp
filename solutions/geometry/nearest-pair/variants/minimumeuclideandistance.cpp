// Problem: Minimum Euclidean Distance (divide-and-conquer version)
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/2194/
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/geometry/nearest-pair/minimumeuclideandistance/
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/geometry/nearest-pair/
// 2 <= n <= 2e5 distinct points, |x|, |y| <= 1e9; print the squared minimum distance (an integer up to 8e18).
// Shamos-Hoey: split by x, solve both halves, merge them by y, then scan the strip |x - midx| <= d in y order.
// T(n) = 2 T(n / 2) + O(n) = O(n log n) because the halves are merged, not sorted again.

#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <vector>

using namespace std;

struct Point {
    long long x, y;
};

long long dist2(const Point &a, const Point &b) {
    long long dx = a.x - b.x, dy = a.y - b.y;
    return dx * dx + dy * dy;
}

long long isqrt(long long v) {
    long long r = (long long)sqrtl((long double)v);
    while (r > 0 && r * r > v) --r;
    while ((r + 1) * (r + 1) <= v) ++r;
    return r;
}

// a[l, r) is sorted by x on entry and by y on exit.
void solve(vector<Point> &a, int l, int r, long long &best, vector<Point> &buf) {
    if (r - l <= 3) {
        for (int i = l; i < r; ++i)
            for (int j = i + 1; j < r; ++j) best = min(best, dist2(a[i], a[j]));
        sort(a.begin() + l, a.begin() + r, [](const Point &p, const Point &q) { return p.y < q.y; });
        return;
    }
    int m = (l + r) / 2;
    long long midx = a[m].x;
    solve(a, l, m, best, buf);
    solve(a, m, r, best, buf);
    merge(a.begin() + l, a.begin() + m, a.begin() + m, a.begin() + r, buf.begin(),
          [](const Point &p, const Point &q) { return p.y < q.y; });
    copy(buf.begin(), buf.begin() + (r - l), a.begin() + l);
    if (best == 0) return;  // cannot happen here (distinct points), kept for safety
    long long d = isqrt(best);
    int t = 0;  // buf[0, t): the strip |x - midx| <= d, in y order
    for (int i = l; i < r; ++i) {
        if (llabs(a[i].x - midx) > d) continue;
        for (int j = t - 1; j >= 0 && a[i].y - buf[j].y <= d; --j) best = min(best, dist2(a[i], buf[j]));
        buf[t++] = a[i];
    }
}

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<Point> p(n);
    for (auto &q : p) scanf("%lld %lld", &q.x, &q.y);
    sort(p.begin(), p.end(), [](const Point &a, const Point &b) { return a.x != b.x ? a.x < b.x : a.y < b.y; });
    long long best = dist2(p[0], p[1]);
    vector<Point> buf(n);
    solve(p, 0, n, best, buf);
    printf("%lld\n", best);
    return 0;
}
