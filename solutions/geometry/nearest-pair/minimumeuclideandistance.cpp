// Problem: Minimum Euclidean Distance
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/2194/
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/geometry/nearest-pair/minimumeuclideandistance/
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/geometry/nearest-pair/
// 2 <= n <= 2e5 distinct points, |x|, |y| <= 1e9; print the squared minimum distance (an integer up to 8e18).

#include <algorithm>
#include <climits>
#include <cmath>
#include <cstdio>
#include <numeric>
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
    for (auto &q : p) scanf("%lld %lld", &q.x, &q.y);
    sort(p.begin(), p.end(), [](const Point &a, const Point &b) { return a.x != b.x ? a.x < b.x : a.y < b.y; });

    long long best = dist2(p[0], p[1]);
    set<pair<long long, int>> strip;  // (y, index in sorted order)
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
    printf("%lld\n", best);
    return 0;
}
