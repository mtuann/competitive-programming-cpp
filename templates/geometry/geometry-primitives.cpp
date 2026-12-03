// Template: geometry primitives (vectors, dot, cross, orientation, exact angle order)
// Signal: left / right of a directed line, clockwise or counter-clockwise turn, collinear, triangle area,
//         right angle, sort directions by angle; integer coordinates.
// Assumes: integer coordinates in long long, y axis pointing up; cross > 0 = counter-clockwise (left turn).
//          dot and cross are computed in __int128: exact for |x|, |y| < 2^62 (differences fit long long, every
//          result below 2^127); several points go in a 0-based vector<Point>.
// Exposes: Point (+, -), dot(u, v), cross(u, v), cross(a, b, c) = cross(b - a, c - a), orientation(a, b, c) in
//          {-1, 0, 1}, norm2(u), upper(u), angle_less(u, v) (counter-clockwise from the +x direction, no atan2).
// Complexity: O(1) time and memory per primitive.
// Main trap: computing the products in int or double (overflow, or a wrong sign near collinear points).
// Demo input: t, then t lines "x1 y1 x2 y2 x3 y3". Demo output: LEFT / RIGHT / TOUCH for p3 against p1 -> p2.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/geometry/vector-orientation/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/geometry/vector-orientation/pointlocationtest/

#include <iostream>

using namespace std;

using i128 = __int128;

struct Point {
    long long x, y;
};

Point operator+(const Point &a, const Point &b) { return {a.x + b.x, a.y + b.y}; }
Point operator-(const Point &a, const Point &b) { return {a.x - b.x, a.y - b.y}; }

i128 dot(const Point &u, const Point &v) { return (i128)u.x * v.x + (i128)u.y * v.y; }
i128 cross(const Point &u, const Point &v) { return (i128)u.x * v.y - (i128)u.y * v.x; }
i128 cross(const Point &a, const Point &b, const Point &c) { return cross(b - a, c - a); }
i128 norm2(const Point &u) { return dot(u, u); }

// +1: a -> b -> c turns counter-clockwise (c left of a -> b); -1: clockwise; 0: collinear.
int orientation(const Point &a, const Point &b, const Point &c) {
    i128 cr = cross(a, b, c);
    return (cr > 0) - (cr < 0);
}

// Angle order of non-zero vectors: angles in [0, pi) first, then [pi, 2 pi); inside one half, by cross.
bool upper(const Point &u) { return u.y > 0 || (u.y == 0 && u.x > 0); }
bool angle_less(const Point &u, const Point &v) {
    if (upper(u) != upper(v)) return upper(u);
    return cross(u, v) > 0;  // same direction: neither is less (tie-break by norm2 if needed)
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int t;
    if (!(cin >> t)) return 0;
    while (t--) {
        Point a, b, c;
        cin >> a.x >> a.y >> b.x >> b.y >> c.x >> c.y;
        int o = orientation(a, b, c);
        cout << (o > 0 ? "LEFT" : o < 0 ? "RIGHT" : "TOUCH") << '\n';
    }
    return 0;
}
