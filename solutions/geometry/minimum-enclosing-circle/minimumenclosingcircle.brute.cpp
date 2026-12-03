// Brute force for Library Checker Minimum Enclosing Circle, O(N^4), with a different characterisation:
// a circle that contains every point is the minimum one exactly when its center lies in the convex hull of the
// input points on it. So the answer is either the circle with diameter a b (for some pair) that contains every
// point, or the circle through a non-obtuse triangle a b c (its center is inside or on the triangle) that
// contains every point. Exact integer signs throughout; no randomness, no incremental updates.
#include <cstdio>
#include <string>
#include <vector>

using namespace std;

using ll = long long;
using i128 = __int128;

struct Point {
    ll x, y;
};

i128 cross(Point o, Point b, Point c) { return (i128)(b.x - o.x) * (c.y - o.y) - (i128)(b.y - o.y) * (c.x - o.x); }
i128 dot(Point o, Point b, Point c) { return (i128)(b.x - o.x) * (c.x - o.x) + (i128)(b.y - o.y) * (c.y - o.y); }

// sign of (|q - O|^2 - r^2) for the circle through a, b, c (not collinear): -1 inside, 0 on, 1 outside
int power_sign(Point a, Point b, Point c, Point q) {
    i128 ax = a.x - q.x, ay = a.y - q.y, bx = b.x - q.x, by = b.y - q.y, cx = c.x - q.x, cy = c.y - q.y;
    i128 det = (ax * ax + ay * ay) * (bx * cy - by * cx) - (bx * bx + by * by) * (ax * cy - ay * cx) +
               (cx * cx + cy * cy) * (ax * by - ay * bx);
    if (cross(a, b, c) < 0) det = -det;
    return det > 0 ? -1 : det == 0 ? 0 : 1;
}

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<Point> p(n);
    for (auto& q : p) scanf("%lld %lld", &q.x, &q.y);
    string out(n, '0');
    for (int a = 0; a < n; ++a)
        for (int b = a + 1; b < n; ++b) {
            bool ok = true;
            for (int q = 0; q < n && ok; ++q) ok = dot(p[q], p[a], p[b]) <= 0;
            if (!ok) continue;
            for (int q = 0; q < n; ++q) out[q] = dot(p[q], p[a], p[b]) == 0 ? '1' : '0';
            puts(out.c_str());
            return 0;
        }
    for (int a = 0; a < n; ++a)
        for (int b = a + 1; b < n; ++b)
            for (int c = b + 1; c < n; ++c) {
                if (cross(p[a], p[b], p[c]) == 0) continue;
                if (dot(p[a], p[b], p[c]) < 0 || dot(p[b], p[a], p[c]) < 0 || dot(p[c], p[a], p[b]) < 0) continue;
                bool ok = true;
                for (int q = 0; q < n && ok; ++q) ok = power_sign(p[a], p[b], p[c], p[q]) <= 0;
                if (!ok) continue;
                for (int q = 0; q < n; ++q) out[q] = power_sign(p[a], p[b], p[c], p[q]) == 0 ? '1' : '0';
                puts(out.c_str());
                return 0;
            }
    return 1;  // unreachable: some pair or non-obtuse triangle always defines the minimum circle
}
