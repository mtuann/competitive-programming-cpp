// Template: point in polygon (ray casting, boundary first) and point in a convex polygon in O(log n)
// Signal: classify query points as outside / on the boundary / inside a polygon given in boundary order.
// Assumes: vertices poly[0..n-1] in a 0-based vector, n >= 3, in boundary order (either direction); the edge after
//          poly[i] goes to poly[(i + 1) % n]; integer coordinates with |x|, |y| <= 1e9 (a cross product is then at
//          most 4e18 in absolute value, and __int128 keeps it exact with room to spare); simple polygon (no
//          self-intersection; repeated or collinear consecutive vertices are fine for point_in_polygon).
//          point_in_convex additionally needs a strictly convex polygon in counter-clockwise order (y up).
// Exposes: point_in_polygon(poly, p) and point_in_convex(poly, p), both returning 0 = outside, 1 = boundary,
//          2 = inside.
// Complexity: point_in_polygon O(n) time per query; point_in_convex O(log n) time per query; O(1) extra memory.
// Main trap: counting a vertex on the ray twice (an edge counts only when min(y) < p.y <= max(y): it owns its upper
//            end, not its lower end) and skipping the boundary test (a point on an edge must not reach the parity test).
// Demo output: 2, 1, 0 (inside, on the right edge, outside the square 0..4 x 0..4), then the same three from
//              point_in_convex.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/geometry/polygon-area-point-location/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/geometry/polygon-area-point-location/pointinpolygon/

#include <algorithm>
#include <iostream>
#include <vector>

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

int point_in_polygon(const vector<Point> &poly, const Point &p) {
    bool inside = false;
    int n = static_cast<int>(poly.size());
    for (int i = 0; i < n; ++i) {
        const Point &a = poly[i];
        const Point &b = poly[(i + 1) % n];
        if (on_segment(a, b, p)) return 1;
        bool below = a.y < p.y;
        bool above = b.y < p.y;
        if (below != above) {
            i128 cr = cross(a, b, p);
            if ((b.y > a.y && cr > 0) || (b.y < a.y && cr < 0)) {
                inside = !inside;
            }
        }
    }
    return inside ? 2 : 0;
}

int point_in_convex(const vector<Point> &poly, const Point &p) {
    int n = static_cast<int>(poly.size());
    const Point &a = poly[0];
    if (cross(a, poly[1], p) < 0 || cross(a, poly[n - 1], p) > 0) return 0;
    int lo = 1, hi = n - 1;  // find the wedge a, poly[lo], poly[lo + 1] that holds p
    while (hi - lo > 1) {
        int mid = (lo + hi) / 2;
        if (cross(a, poly[mid], p) >= 0) lo = mid;
        else hi = mid;
    }
    i128 c = cross(poly[lo], poly[lo + 1], p);
    if (c < 0) return 0;
    if (c == 0) return 1;
    if (lo == 1 && cross(a, poly[1], p) == 0) return 1;
    if (lo + 1 == n - 1 && cross(a, poly[n - 1], p) == 0) return 1;
    return 2;
}

int main() {
    vector<Point> poly = {
        {0, 0},
        {4, 0},
        {4, 4},
        {0, 4}
    };
    cout << point_in_polygon(poly, {2, 2}) << '\n';
    cout << point_in_polygon(poly, {4, 2}) << '\n';
    cout << point_in_polygon(poly, {5, 2}) << '\n';
    cout << point_in_convex(poly, {2, 2}) << ' ' << point_in_convex(poly, {4, 2}) << ' '
         << point_in_convex(poly, {5, 2}) << '\n';
    return 0;
}
