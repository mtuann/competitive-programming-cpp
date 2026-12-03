// Problem: Minimum Enclosing Circle
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/minimum_enclosing_circle
// Topic: geometry, minimum enclosing circle (Welzl's randomized incremental algorithm)
// Idea: shuffle, then the three nested loops of templates/geometry/min-enclosing-circle.cpp keep the circle as
// its 1-3 support points; every "inside / on / outside" question is an exact integer sign (Thales dot product
// for a diameter, the in-circle determinant for three points). The answer marks the points with side() == 0.
// Limits: 2 <= N <= 1e5, |x|, |y| <= 1e4, points distinct; expected O(N).

#include <algorithm>
#include <chrono>
#include <cstdio>
#include <random>
#include <string>
#include <vector>

using namespace std;

using ll = long long;
using i128 = __int128;

struct Point {
    ll x, y;
};
bool operator==(const Point& a, const Point& b) { return a.x == b.x && a.y == b.y; }

i128 cross(const Point& o, const Point& b, const Point& c) { return (i128)(b.x - o.x) * (c.y - o.y) - (i128)(b.y - o.y) * (c.x - o.x); }
i128 dot(const Point& o, const Point& b, const Point& c) { return (i128)(b.x - o.x) * (c.x - o.x) + (i128)(b.y - o.y) * (c.y - o.y); }

struct Circle {
    int k = 0;
    Point p[3];
};

int side(const Circle& C, const Point& q) {
    if (C.k == 0) return -1;
    if (C.k == 1) return q == C.p[0] ? 0 : -1;
    if (C.k == 2) {
        i128 d = dot(q, C.p[0], C.p[1]);
        return d < 0 ? 1 : d == 0 ? 0 : -1;
    }
    const Point &a = C.p[0], &b = C.p[1], &c = C.p[2];
    i128 ax = a.x - q.x, ay = a.y - q.y, bx = b.x - q.x, by = b.y - q.y, cx = c.x - q.x, cy = c.y - q.y;
    i128 det = (ax * ax + ay * ay) * (bx * cy - by * cx) + (bx * bx + by * by) * (cx * ay - cy * ax) +
               (cx * cx + cy * cy) * (ax * by - ay * bx);
    if (cross(a, b, c) < 0) det = -det;
    return det > 0 ? 1 : det == 0 ? 0 : -1;
}

Circle min_enclosing_circle(vector<Point> pts) {
    static mt19937_64 rng(chrono::steady_clock::now().time_since_epoch().count());
    shuffle(pts.begin(), pts.end(), rng);
    Circle C;
    int n = pts.size();
    for (int i = 0; i < n; ++i) {
        if (side(C, pts[i]) >= 0) continue;
        C.k = 1, C.p[0] = pts[i];
        for (int j = 0; j < i; ++j) {
            if (side(C, pts[j]) >= 0) continue;
            C.k = 2, C.p[0] = pts[i], C.p[1] = pts[j];
            for (int k = 0; k < j; ++k) {
                if (side(C, pts[k]) >= 0) continue;
                C.k = 3, C.p[0] = pts[i], C.p[1] = pts[j], C.p[2] = pts[k];
            }
        }
    }
    return C;
}

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<Point> pts(n);
    for (auto& p : pts) scanf("%lld %lld", &p.x, &p.y);
    Circle C = min_enclosing_circle(pts);       // the copy is shuffled; pts keeps the input order
    string out(n, '0');
    for (int i = 0; i < n; ++i)
        if (side(C, pts[i]) == 0) out[i] = '1';
    puts(out.c_str());
    return 0;
}
