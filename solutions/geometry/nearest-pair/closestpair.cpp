// Problem: Closest Pair
// Judge: AOJ
// Source URL: https://judge.u-aizu.ac.jp/onlinejudge/description.jsp?id=CGL_5_A
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/geometry/nearest-pair/closestpair/
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/geometry/nearest-pair/
// 2 <= n <= 1e5, real coordinates in [-100, 100] with at most 6 decimals; print the distance (error < 1e-6).
// Scaling by 1e6 makes every coordinate an exact integer (|x| <= 1e8), so the integer sweep applies.

#include <algorithm>
#include <climits>
#include <cmath>
#include <cstdio>
#include <set>
#include <utility>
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

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<Point> p(n);
    for (auto &q : p) {
        double x, y;
        scanf("%lf %lf", &x, &y);
        q = {llround(x * 1e6), llround(y * 1e6)};  // exact: at most 6 decimals
    }
    sort(p.begin(), p.end(), [](const Point &a, const Point &b) { return a.x != b.x ? a.x < b.x : a.y < b.y; });

    long long best = dist2(p[0], p[1]);
    set<pair<long long, int>> strip;
    int left = 0;
    for (int k = 0; k < n && best > 0; ++k) {
        long long d = isqrt(best);
        while (p[left].x < p[k].x - d) {
            strip.erase({p[left].y, left});
            ++left;
        }
        for (auto it = strip.lower_bound({p[k].y - d, INT_MIN}); it != strip.end() && it->first <= p[k].y + d; ++it)
            best = min(best, dist2(p[k], p[it->second]));
        strip.insert({p[k].y, k});
    }
    printf("%.10Lf\n", sqrtl((long double)best) / 1e6L);
    return 0;
}
