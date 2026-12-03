// Brute force for Big Brother: clip a big square by one edge half-plane at a time
// (Sutherland-Hodgman), which needs no angle sort and no deque. O(n * k) with k the current
// number of clipped vertices, so it is only usable on small inputs.

#include <algorithm>
#include <cmath>
#include <cstdio>
#include <vector>

using namespace std;

using ld = long double;

struct Point {
    ld x = 0, y = 0;
};

ld cross(ld ax, ld ay, ld bx, ld by) { return ax * by - ay * bx; }

// Signed distance of r from the directed line a -> b, positive on the left.
ld side(const Point &a, const Point &b, const Point &r) {
    ld dx = b.x - a.x, dy = b.y - a.y;
    return cross(dx, dy, r.x - a.x, r.y - a.y) / hypotl(dx, dy);
}

// Keep the part of `poly` that lies left of the directed line a -> b.
vector<Point> clip(const vector<Point> &poly, const Point &a, const Point &b) {
    vector<Point> out;
    int n = static_cast<int>(poly.size());
    for (int i = 0; i < n; ++i) {
        const Point &p = poly[i];
        const Point &q = poly[(i + 1) % n];
        ld sp = side(a, b, p), sq = side(a, b, q);
        if (sp >= -1e-9L) out.push_back(p);
        if ((sp > 1e-9L && sq < -1e-9L) || (sp < -1e-9L && sq > 1e-9L)) {
            ld t = sp / (sp - sq);
            out.push_back({p.x + t * (q.x - p.x), p.y + t * (q.y - p.y)});
        }
    }
    return out;
}

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<Point> poly(n);
    for (int i = 0; i < n; ++i) {
        long long x, y;
        if (scanf("%lld %lld", &x, &y) != 2) return 0;
        poly[i] = {static_cast<ld>(x), static_cast<ld>(y)};
    }

    ld twice = 0;
    for (int i = 0; i < n; ++i) {
        int j = (i + 1) % n;
        twice += cross(poly[i].x, poly[i].y, poly[j].x, poly[j].y);
    }
    bool ccw = twice > 0;

    const ld B = 2e7L;
    vector<Point> region = {{-B, -B}, {B, -B}, {B, B}, {-B, B}};
    for (int i = 0; i < n && !region.empty(); ++i) {
        Point a = poly[i], b = poly[(i + 1) % n];
        if (a.x == b.x && a.y == b.y) continue;
        if (ccw) {
            region = clip(region, a, b);
        } else {
            region = clip(region, b, a);
        }
    }

    ld area2 = 0;
    int k = static_cast<int>(region.size());
    for (int i = 0; i < k; ++i) {
        int j = (i + 1) % k;
        area2 += cross(region[i].x, region[i].y, region[j].x, region[j].y);
    }
    ld area = k < 3 ? 0.0L : fabsl(area2) / 2.0L;
    printf("%.6f\n", static_cast<double>(area));
    return 0;
}
