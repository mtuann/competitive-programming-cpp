// Problem: Big Brother (NCPC 2020)
// Judge: Kattis
// Source URL: https://open.kattis.com/problems/bigbrother
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/geometry/half-plane-intersection/bigbrother/
//
// The camera sees the whole floor exactly when it stands in the KERNEL of the polygon: the set of points
// that are on the inner side of every edge line. That is the intersection of the n inward half-planes of
// the edges, so the answer is the area of one half-plane intersection.
//
// The input is clockwise (the statement says so, and the signed area confirms it), so each edge is used
// reversed: the interior then lies to the LEFT of every directed edge, which is the template's convention.

#include <algorithm>
#include <cmath>
#include <cstdio>
#include <deque>
#include <vector>

using namespace std;

using ld = long double;

static constexpr ld EPS_DIST = 1e-9L;
static constexpr ld EPS_SIN = 1e-12L;
static constexpr ld EPS_FEASIBLE = 1e-6L;

struct Point {
    ld x = 0, y = 0;
    Point operator+(const Point &o) const { return {x + o.x, y + o.y}; }
    Point operator-(const Point &o) const { return {x - o.x, y - o.y}; }
    Point operator*(ld k) const { return {x * k, y * k}; }
};

ld cross(const Point &a, const Point &b) { return a.x * b.y - a.y * b.x; }

ld dot(const Point &a, const Point &b) { return a.x * b.x + a.y * b.y; }

struct HalfPlane {
    Point p, pq;
    ld angle = 0, len = 1;

    HalfPlane() = default;
    HalfPlane(const Point &a, const Point &b)
        : p(a), pq(b - a), angle(atan2l(b.y - a.y, b.x - a.x)), len(hypotl(b.x - a.x, b.y - a.y)) {}

    ld dist(const Point &r) const { return cross(pq, r - p) / len; }
    bool outside(const Point &r) const { return dist(r) < -EPS_DIST; }
};

bool parallel(const HalfPlane &a, const HalfPlane &b) {
    return fabsl(cross(a.pq, b.pq)) <= EPS_SIN * a.len * b.len;
}

bool same_direction(const HalfPlane &a, const HalfPlane &b) {
    return parallel(a, b) && dot(a.pq, b.pq) > 0;
}

bool halfplane_cmp(const HalfPlane &a, const HalfPlane &b) {
    if (!same_direction(a, b)) return a.angle < b.angle;
    return a.dist(b.p) < 0;
}

Point line_intersection(const HalfPlane &a, const HalfPlane &b) {
    ld t = cross(b.p - a.p, b.pq) / cross(a.pq, b.pq);
    return a.p + a.pq * t;
}

ld polygon_area(const vector<Point> &poly) {
    int n = static_cast<int>(poly.size());
    if (n < 3) return 0.0L;
    ld twice = 0;
    for (int i = 0; i < n; ++i) twice += cross(poly[i], poly[(i + 1) % n]);
    return fabsl(twice) / 2.0L;
}

vector<Point> halfplane_intersection(vector<HalfPlane> hps, ld box) {
    hps.emplace_back(Point{-box, -box}, Point{box, -box});
    hps.emplace_back(Point{box, -box}, Point{box, box});
    hps.emplace_back(Point{box, box}, Point{-box, box});
    hps.emplace_back(Point{-box, box}, Point{-box, -box});

    sort(hps.begin(), hps.end(), halfplane_cmp);
    vector<HalfPlane> uniq;
    uniq.reserve(hps.size());
    for (const HalfPlane &h : hps) {
        if (!uniq.empty() && same_direction(uniq.back(), h)) continue;
        uniq.push_back(h);
    }

    deque<HalfPlane> dq;
    deque<Point> pts;
    for (const HalfPlane &h : uniq) {
        while (!pts.empty() && h.outside(pts.back())) {
            dq.pop_back();
            pts.pop_back();
        }
        while (!pts.empty() && h.outside(pts.front())) {
            dq.pop_front();
            pts.pop_front();
        }
        if (!dq.empty() && parallel(dq.back(), h)) return {};
        if (!dq.empty()) pts.push_back(line_intersection(dq.back(), h));
        dq.push_back(h);
    }

    while (dq.size() > 2 && dq.front().outside(pts.back())) {
        dq.pop_back();
        pts.pop_back();
    }
    while (dq.size() > 2 && dq.back().outside(pts.front())) {
        dq.pop_front();
        pts.pop_front();
    }
    if (dq.size() < 3) return {};
    pts.push_back(line_intersection(dq.back(), dq.front()));
    vector<Point> poly(pts.begin(), pts.end());

    Point c{0, 0};
    for (const Point &q : poly) c = c + q;
    c = c * (1.0L / static_cast<ld>(poly.size()));
    for (const HalfPlane &h : hps)
        if (h.dist(c) < -EPS_FEASIBLE) return {};
    return poly;
}

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<Point> poly(n);
    for (int i = 0; i < n; ++i) {
        long long x, y;
        if (scanf("%lld %lld", &x, &y) != 2) return 0;
        poly[i] = Point{static_cast<ld>(x), static_cast<ld>(y)};
    }

    // Signed area in long double is exact enough here: |coordinates| <= 1e7, so the terms are at most 1e14
    // and long double keeps 64 mantissa bits (about 1.8e19).
    ld twice = 0;
    for (int i = 0; i < n; ++i) twice += cross(poly[i], poly[(i + 1) % n]);
    bool ccw = twice > 0;

    vector<HalfPlane> hps;
    hps.reserve(n);
    for (int i = 0; i < n; ++i) {
        Point a = poly[i], b = poly[(i + 1) % n];
        if (a.x == b.x && a.y == b.y) continue;   // a repeated vertex would give a zero-length direction
        if (ccw) {
            hps.emplace_back(a, b);
        } else {
            hps.emplace_back(b, a);
        }
    }

    // The floor lies in [0, 1e7]^2, so the kernel does too: a box of 2e7 never cuts it.
    vector<Point> kernel = halfplane_intersection(hps, 2e7L);
    printf("%.6f\n", static_cast<double>(polygon_area(kernel)));
    return 0;
}
