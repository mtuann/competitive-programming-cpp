// Template: half-plane intersection (sort by angle, then a deque)
// Signal: many linear constraints "stay on this side of a line" whose common region is wanted as a polygon, an area, or an emptiness test.
// Assumes: every half-plane keeps the LEFT side of its directed boundary line p -> q (p != q); a square bounding box of side 2*box is
//          always added, so the answer is a bounded convex polygon in counter-clockwise order, 0-based, and an empty result really means
//          "no feasible point"; long double throughout, coordinates and box up to about 1e9.
// Exposes: Point, HalfPlane(a, b), HalfPlane::dist / outside, halfplane_intersection(hps, box), line_intersection, polygon_area.
// Complexity: O(n log n) for the sort plus O(n) for the deque; O(n) memory.
// Main trap: feeding a right-side constraint without flipping it, forgetting the bounding box (unbounded then looks empty),
//            or comparing the sides with an absolute epsilon on raw cross products instead of on distances.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/geometry/half-plane-intersection/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/geometry/half-plane-intersection/bigbrother/

#include <algorithm>
#include <cmath>
#include <deque>
#include <iomanip>
#include <iostream>
#include <vector>

using namespace std;

using ld = long double;

// A point is accepted when it is at most EPS_DIST to the right of a boundary line. This is a DISTANCE,
// so it does not grow with the size of the coordinates (cross(pq, r - p) does).
static constexpr ld EPS_DIST = 1e-9L;
// Two directions count as parallel when the sine of the angle between them is below EPS_SIN.
static constexpr ld EPS_SIN = 1e-12L;
// Tolerance of the final feasibility test (also a distance); looser than EPS_DIST because the
// centroid it tests is computed from already rounded vertices.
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
    Point p;    // a point of the boundary line
    Point pq;   // its direction; the half-plane keeps the left side of p -> p + pq
    ld angle = 0;
    ld len = 1;

    HalfPlane() = default;
    HalfPlane(const Point &a, const Point &b)
        : p(a), pq(b - a), angle(atan2l(b.y - a.y, b.x - a.x)), len(hypotl(b.x - a.x, b.y - a.y)) {}

    // Signed distance from the boundary line: positive on the kept side, negative on the forbidden one.
    ld dist(const Point &r) const { return cross(pq, r - p) / len; }
    bool outside(const Point &r) const { return dist(r) < -EPS_DIST; }
};

bool parallel(const HalfPlane &a, const HalfPlane &b) {
    return fabsl(cross(a.pq, b.pq)) <= EPS_SIN * a.len * b.len;
}

bool same_direction(const HalfPlane &a, const HalfPlane &b) {
    return parallel(a, b) && dot(a.pq, b.pq) > 0;
}

// Sort by the angle of the boundary direction; among equal directions the MOST restrictive one comes first,
// so a single pass can keep the first of each direction.
bool halfplane_cmp(const HalfPlane &a, const HalfPlane &b) {
    if (!same_direction(a, b)) return a.angle < b.angle;
    return a.dist(b.p) < 0;
}

// The intersection point of the two boundary lines; the caller guarantees they are not parallel.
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

// The intersection of the half-planes, clipped to the square [-box, box]^2. `box` must be large enough that the
// square does not cut the real region. The result is a convex polygon in counter-clockwise order; an empty
// vector means the intersection is empty (or a single point / segment, which has area 0 anyway).
vector<Point> halfplane_intersection(vector<HalfPlane> hps, ld box) {
    hps.emplace_back(Point{-box, -box}, Point{box, -box});
    hps.emplace_back(Point{box, -box}, Point{box, box});
    hps.emplace_back(Point{box, box}, Point{-box, box});
    hps.emplace_back(Point{-box, box}, Point{-box, -box});

    sort(hps.begin(), hps.end(), halfplane_cmp);
    vector<HalfPlane> uniq;
    uniq.reserve(hps.size());
    for (const HalfPlane &h : hps) {
        if (!uniq.empty() && same_direction(uniq.back(), h)) continue;   // a looser copy of a kept direction
        uniq.push_back(h);
    }

    deque<HalfPlane> dq;
    deque<Point> pts;   // pts[i] is the intersection of dq[i] and dq[i + 1]
    for (const HalfPlane &h : uniq) {
        while (!pts.empty() && h.outside(pts.back())) {
            dq.pop_back();
            pts.pop_back();
        }
        while (!pts.empty() && h.outside(pts.front())) {
            dq.pop_front();
            pts.pop_front();
        }
        // After the sort every direction is unique, so "parallel" here means opposite directions with
        // nothing in between: the strip they leave is empty.
        if (!dq.empty() && parallel(dq.back(), h)) return {};
        if (!dq.empty()) pts.push_back(line_intersection(dq.back(), h));
        dq.push_back(h);
    }

    // Close the cycle: the first half-planes may be invalidated by the last ones.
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

    // Safety net. The deque is proved to end with the right polygon only when the intersection is
    // NOT empty; on an empty instance it can survive with three or more half-planes and return a
    // polygon that no point of the plane satisfies. One feasibility test of the centroid against
    // every half-plane settles it in O(n) (if the intersection is empty, no point passes).
    Point c{0, 0};
    for (const Point &q : poly) c = c + q;
    c = c * (1.0L / static_cast<ld>(poly.size()));
    for (const HalfPlane &h : hps)
        if (h.dist(c) < -EPS_FEASIBLE) return {};
    return poly;
}

int main() {
    // The unit square as four half-planes, each keeping its left side.
    vector<HalfPlane> hps = {
        HalfPlane({0, 0}, {1, 0}),
        HalfPlane({1, 0}, {1, 1}),
        HalfPlane({1, 1}, {0, 1}),
        HalfPlane({0, 1}, {0, 0}),
    };
    vector<Point> poly = halfplane_intersection(hps, 1e3L);
    cout << poly.size() << '\n';
    cout << fixed << setprecision(10) << static_cast<double>(polygon_area(poly)) << '\n';
    return 0;
}
