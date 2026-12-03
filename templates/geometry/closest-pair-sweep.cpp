// Template: closest pair of points (sweep by x, strip ordered by y; divide and conquer as a second route)
// Signal: one static set of points; the smallest Euclidean distance (or its square) over all pairs.
// Assumes: points in a 0-based vector<Point>, n >= 2, any order, duplicates allowed, integer
//          coordinates with |x|, |y| <= 1e9 (a squared distance is at most 8e18 < 2^63 - 1).
//          closest_pair returns the squared distance and the 0-based input indices i, j of one closest pair.
// Exposes: Point, dist2(a, b), isqrt(v), ClosestPair, closest_pair(pts) (sweep), closest_pair_dc(pts) (divide and conquer).
// Complexity: O(n log n) time, O(n) memory, for both routes.
// Main trap: comparing a squared distance with an unsquared one; the strip half-width is d = floor(sqrt(best)).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/geometry/nearest-pair/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/geometry/nearest-pair/minimumeuclideandistance/

#include <algorithm>
#include <climits>
#include <cmath>
#include <iostream>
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

// floor(sqrt(v)) exactly, for 0 <= v <= 8e18.
long long isqrt(long long v) {
    long long r = (long long)sqrtl((long double)v);
    while (r > 0 && r * r > v) --r;
    while ((r + 1) * (r + 1) <= v) ++r;
    return r;
}

struct ClosestPair {
    long long d2;  // squared distance
    int i, j;      // 0-based input indices
};

ClosestPair closest_pair(const vector<Point> &pts) {
    int n = pts.size();
    vector<int> ord(n);
    iota(ord.begin(), ord.end(), 0);
    sort(ord.begin(), ord.end(), [&](int a, int b) {
        return pts[a].x != pts[b].x ? pts[a].x < pts[b].x : pts[a].y < pts[b].y;
    });
    ClosestPair best{dist2(pts[ord[0]], pts[ord[1]]), ord[0], ord[1]};
    set<pair<long long, int>> strip;  // (y, index) of the points with x >= p.x - d
    int left = 0;
    for (int k = 0; k < n && best.d2 > 0; ++k) {  // best.d2 == 0: duplicates, nothing can beat it
        const Point &p = pts[ord[k]];
        long long d = isqrt(best.d2);
        while (pts[ord[left]].x < p.x - d) {  // dx > d, so dx^2 > best: too far forever
            strip.erase({pts[ord[left]].y, ord[left]});
            ++left;
        }
        for (auto it = strip.lower_bound({p.y - d, INT_MIN}); it != strip.end() && it->first <= p.y + d; ++it) {
            long long c = dist2(p, pts[it->second]);
            if (c < best.d2) best = {c, it->second, ord[k]};
        }
        strip.insert({p.y, ord[k]});
    }
    return best;
}

// Divide and conquer (Shamos-Hoey): a[l, r) is sorted by x on entry and by y on exit.
// T(n) = 2 T(n / 2) + O(n) because the halves are merged by y instead of sorted again.
void closest_rec(vector<Point> &a, int l, int r, long long &best, vector<Point> &buf) {
    if (r - l <= 3) {
        for (int i = l; i < r; ++i)
            for (int j = i + 1; j < r; ++j) best = min(best, dist2(a[i], a[j]));
        sort(a.begin() + l, a.begin() + r, [](const Point &p, const Point &q) { return p.y < q.y; });
        return;
    }
    int m = (l + r) / 2;
    long long midx = a[m].x;
    closest_rec(a, l, m, best, buf);
    closest_rec(a, m, r, best, buf);
    merge(a.begin() + l, a.begin() + m, a.begin() + m, a.begin() + r, buf.begin(),
          [](const Point &p, const Point &q) { return p.y < q.y; });
    copy(buf.begin(), buf.begin() + (r - l), a.begin() + l);
    // best == 0: duplicates were found and nothing can beat them. Without this stop the strip
    // scan below has d = 0, keeps every equal point, and turns quadratic (all points equal).
    if (best == 0) return;
    long long d = isqrt(best);
    int t = 0;  // buf[0, t): the strip |x - midx| <= d, in y order
    for (int i = l; i < r; ++i) {
        if (llabs(a[i].x - midx) > d) continue;
        for (int j = t - 1; j >= 0 && a[i].y - buf[j].y <= d; --j) best = min(best, dist2(a[i], buf[j]));
        buf[t++] = a[i];
    }
}

long long closest_pair_dc(vector<Point> a) {
    sort(a.begin(), a.end(), [](const Point &p, const Point &q) { return p.x != q.x ? p.x < q.x : p.y < q.y; });
    long long best = dist2(a[0], a[1]);
    vector<Point> buf(a.size());
    closest_rec(a, 0, a.size(), best, buf);
    return best;
}

int main() {
    vector<Point> pts = {{2, 1}, {4, 4}, {1, 2}, {6, 3}};
    ClosestPair r = closest_pair(pts);
    cout << r.d2 << ' ' << r.i << ' ' << r.j << ' ' << closest_pair_dc(pts) << '\n';  // 2 2 0 2
    return 0;
}
