// Template: convex hull (Andrew's monotone chain)
// Signal: a static set of points in the plane; you need the smallest convex polygon around them.
// Assumes: points in a 0-based vector<Point> (any order, duplicates allowed); integer coordinates
//   with |x|, |y| <= 1e9 (cross in __int128, so larger values are fine too); y points up, so
//   cross > 0 means a counter-clockwise (left) turn.
// Exposes: Point, cross(a, b), convex_hull(pts) (corners only) and convex_hull_boundary(pts)
//   (every input point on the boundary, as CSES 2195 asks).
// Output: distinct points counter-clockwise, starting at the smallest (x, y) point (leftmost,
//   lowest on ties), first point not repeated. Fewer than 3 distinct points, or all collinear:
//   convex_hull returns the 1 or 2 extreme points, convex_hull_boundary every point sorted by (x, y).
// Complexity: O(n log n) time for the sort, then O(n); O(n) memory.
// Main trap: the pop rule decides the collinear policy: <= 0 drops boundary points, < 0 keeps them
//   (and then an all-collinear input needs its own branch).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/geometry/convex-hull/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/geometry/convex-hull/convexhull/

#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

struct Point {
    long long x, y;
    bool operator<(const Point &other) const {
        if (x != other.x) return x < other.x;
        return y < other.y;
    }
};

Point operator-(const Point &a, const Point &b) {
    return {a.x - b.x, a.y - b.y};
}

__int128 cross(const Point &a, const Point &b) {
    return static_cast<__int128>(a.x) * b.y - static_cast<__int128>(a.y) * b.x;
}

vector<Point> convex_hull(vector<Point> pts) {
    sort(pts.begin(), pts.end());
    pts.erase(unique(pts.begin(), pts.end(), [](const Point &a, const Point &b) {
        return a.x == b.x && a.y == b.y;
    }), pts.end());
    if (pts.size() <= 1) return pts;
    vector<Point> lower, upper;
    for (const Point &p : pts) {
        while (lower.size() >= 2 &&
               cross(lower.back() - lower[lower.size() - 2], p - lower.back()) <= 0) {
            lower.pop_back();
        }
        lower.push_back(p);
    }
    for (int i = static_cast<int>(pts.size()) - 1; i >= 0; --i) {
        const Point &p = pts[i];
        while (upper.size() >= 2 &&
               cross(upper.back() - upper[upper.size() - 2], p - upper.back()) <= 0) {
            upper.pop_back();
        }
        upper.push_back(p);
    }
    lower.pop_back();
    upper.pop_back();
    lower.insert(lower.end(), upper.begin(), upper.end());
    return lower;
}

vector<Point> convex_hull_boundary(vector<Point> pts) {
    sort(pts.begin(), pts.end());
    pts.erase(unique(pts.begin(), pts.end(), [](const Point &a, const Point &b) {
        return a.x == b.x && a.y == b.y;
    }), pts.end());
    if (pts.size() <= 2) return pts;
    bool line = true;  // all collinear: both passes would keep every point, twice
    for (size_t i = 2; i < pts.size(); ++i)
        if (cross(pts[1] - pts[0], pts[i] - pts[0]) != 0) line = false;
    if (line) return pts;
    vector<Point> lower, upper;
    for (const Point &p : pts) {
        while (lower.size() >= 2 &&
               cross(lower.back() - lower[lower.size() - 2], p - lower.back()) < 0) {
            lower.pop_back();
        }
        lower.push_back(p);
    }
    for (int i = static_cast<int>(pts.size()) - 1; i >= 0; --i) {
        const Point &p = pts[i];
        while (upper.size() >= 2 &&
               cross(upper.back() - upper[upper.size() - 2], p - upper.back()) < 0) {
            upper.pop_back();
        }
        upper.push_back(p);
    }
    lower.pop_back();
    upper.pop_back();
    lower.insert(lower.end(), upper.begin(), upper.end());
    return lower;
}

int main() {
    vector<Point> pts = {{2, 1}, {2, 5}, {3, 3}, {4, 3}, {4, 4}, {6, 3}};
    for (const Point &p : convex_hull(pts)) cout << p.x << ' ' << p.y << '\n';
    cout << '\n';
    for (const Point &p : convex_hull_boundary(pts)) cout << p.x << ' ' << p.y << '\n';
    return 0;
}
