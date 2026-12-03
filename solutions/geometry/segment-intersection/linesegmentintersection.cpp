// Problem: Line Segment Intersection
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/2190
// Topic: geometry, segment intersection
// Idea: closed segments (touching counts). Four orientation signs decide a proper crossing; when one of them is 0
// the point is on the other segment's line, and an inclusive box test decides whether it is on the segment itself.
// Limits: t <= 1e5, |x|, |y| <= 1e9: one cross product is at most 4e18 in absolute value (fits long long), but it is
// computed in __int128 so the same code stays safe for larger coordinates. O(1) time and memory per test.

#include <algorithm>
#include <iostream>

using namespace std;

using i128 = __int128_t;

struct Point {
    long long x, y;
};

i128 cross(const Point &a, const Point &b, const Point &c) {  // cross(b - a, c - a)
    return static_cast<i128>(b.x - a.x) * (c.y - a.y) - static_cast<i128>(b.y - a.y) * (c.x - a.x);
}

int sgn(i128 x) { return (x > 0) - (x < 0); }

bool on_segment(const Point &a, const Point &b, const Point &p) {
    if (cross(a, b, p) != 0) return false;
    return min(a.x, b.x) <= p.x && p.x <= max(a.x, b.x) &&
           min(a.y, b.y) <= p.y && p.y <= max(a.y, b.y);
}

bool segments_intersect(const Point &a, const Point &b, const Point &c, const Point &d) {
    int ab_c = sgn(cross(a, b, c));
    int ab_d = sgn(cross(a, b, d));
    int cd_a = sgn(cross(c, d, a));
    int cd_b = sgn(cross(c, d, b));

    if (ab_c == 0 && on_segment(a, b, c)) return true;
    if (ab_d == 0 && on_segment(a, b, d)) return true;
    if (cd_a == 0 && on_segment(c, d, a)) return true;
    if (cd_b == 0 && on_segment(c, d, b)) return true;

    return ab_c * ab_d < 0 && cd_a * cd_b < 0;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int t;
    cin >> t;
    while (t--) {
        Point a, b, c, d;
        cin >> a.x >> a.y >> b.x >> b.y >> c.x >> c.y >> d.x >> d.y;
        cout << (segments_intersect(a, b, c, d) ? "YES" : "NO") << '\n';
    }
    return 0;
}
