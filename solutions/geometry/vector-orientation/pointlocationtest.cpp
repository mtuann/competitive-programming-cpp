// Problem: Point Location Test
// Judge: CSES 2189
// Source URL: https://cses.fi/problemset/task/2189
// Topic: geometry, vector orientation
// Idea: the sign of cross(p2 - p1, p3 - p1): > 0 LEFT, < 0 RIGHT, 0 TOUCH (on the infinite line).
// Limits: t <= 1e5, |x|, |y| <= 1e9, p1 != p2. The cross fits long long (|cross| <= 4e18), __int128 keeps a margin.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/geometry/vector-orientation/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/geometry/vector-orientation/pointlocationtest/

#include <iostream>

using namespace std;

struct Point {
    long long x, y;
};

Point operator-(const Point &a, const Point &b) { return {a.x - b.x, a.y - b.y}; }

__int128 cross(const Point &u, const Point &v) { return (__int128)u.x * v.y - (__int128)u.y * v.x; }

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int t;
    cin >> t;
    while (t--) {
        Point a, b, p;
        cin >> a.x >> a.y >> b.x >> b.y >> p.x >> p.y;
        __int128 c = cross(b - a, p - a);
        if (c > 0) cout << "LEFT\n";
        else if (c < 0) cout << "RIGHT\n";
        else cout << "TOUCH\n";
    }
    return 0;
}
