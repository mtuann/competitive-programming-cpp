// Template: segment intersection
// Signal: decide whether two closed segments share a point (crossing, touching at an endpoint, collinear overlap).
// Assumes: integer points {x, y} with |x|, |y| < 2^62 (so b - a fits long long); cross products in __int128;
//          closed segments (endpoints count); a segment may be a single point (a == b); y points up, so
//          cross(a, b, c) > 0 means c is left of the directed line a -> b (counter-clockwise).
//          No arrays: the functions take points by value (a CSES input is read straight into them).
// Exposes: Point, cross(a, b), cross(a, b, c), sgn(x), on_segment(a, b, p), segments_intersect(a, b, c, d) (closed),
//          segments_cross_properly(a, b, c, d) (strict: one common point, interior to both),
//          line_intersection(a, b, c, d, nx, ny, den) (the crossing point of two non-parallel lines, exact rational).
// Complexity: O(1) time and memory per call.
// Main trap: treating cross = 0 as "they meet" (collinear segments can be disjoint) or testing the bounding box
//            without the collinearity check first.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/geometry/segment-intersection/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/geometry/segment-intersection/linesegmentintersection/

#include <algorithm>
#include <iostream>

using namespace std;

using i128 = __int128_t;

struct Point {
    long long x, y;
};

Point operator-(const Point &a, const Point &b) {
    return {a.x - b.x, a.y - b.y};
}

i128 cross(const Point &a, const Point &b) {
    return static_cast<i128>(a.x) * b.y - static_cast<i128>(a.y) * b.x;
}

i128 cross(const Point &a, const Point &b, const Point &c) {
    return cross(b - a, c - a);
}

bool on_segment(const Point &a, const Point &b, const Point &p) {
    if (cross(a, b, p) != 0) return false;
    return min(a.x, b.x) <= p.x && p.x <= max(a.x, b.x) &&
           min(a.y, b.y) <= p.y && p.y <= max(a.y, b.y);
}

int sgn(i128 x) {
    if (x > 0) return 1;
    if (x < 0) return -1;
    return 0;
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

// Strict policy: true only when the segments cross at one point that is interior to both
// (no endpoint touching, no collinear overlap).
bool segments_cross_properly(const Point &a, const Point &b, const Point &c, const Point &d) {
    return sgn(cross(a, b, c)) * sgn(cross(a, b, d)) < 0 &&
           sgn(cross(c, d, a)) * sgn(cross(c, d, b)) < 0;
}

// Lines ab and cd (a != b, c != d) not parallel: the crossing point is (nx / den, ny / den), den > 0.
// Returns false for parallel or collinear lines. |nx|, |ny| <= 24 C^3 for |coordinates| <= C: fits __int128 up to C ~ 1.9e12.
bool line_intersection(const Point &a, const Point &b, const Point &c, const Point &d,
                       i128 &nx, i128 &ny, i128 &den) {
    den = cross(b - a, d - c);
    if (den == 0) return false;
    i128 t = cross(c - a, d - c);  // the point is a + (b - a) * t / den
    nx = static_cast<i128>(a.x) * den + static_cast<i128>(b.x - a.x) * t;
    ny = static_cast<i128>(a.y) * den + static_cast<i128>(b.y - a.y) * t;
    if (den < 0) den = -den, nx = -nx, ny = -ny;
    return true;
}

int main() {
    cout << segments_intersect({0, 0}, {4, 4}, {0, 4}, {4, 0}) << '\n';       // 1: proper crossing
    cout << segments_intersect({0, 0}, {2, 0}, {5, 0}, {8, 0}) << '\n';       // 0: collinear, disjoint
    cout << segments_cross_properly({0, 0}, {4, 0}, {4, 0}, {7, 3}) << '\n';  // 0: only touching
    return 0;
}
