// Problem: Convex Hull
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/2195
// Topic: geometry, convex hull
// Idea: Andrew's monotone chain with the keep-collinear rule: pop only on a strict clockwise
// turn (cross < 0), so every point on the boundary stays, as the judge asks. Points are
// distinct and the hull has positive area here, but the all-collinear branch is kept so the
// function is safe on any input.
// Limits: n <= 2e5, |x|, |y| <= 1e9; cross products in __int128.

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
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<Point> pts(n);
    for (Point &p : pts) cin >> p.x >> p.y;
    vector<Point> hull = convex_hull_boundary(pts);
    cout << hull.size() << '\n';
    for (const Point &p : hull) cout << p.x << ' ' << p.y << '\n';
    return 0;
}
