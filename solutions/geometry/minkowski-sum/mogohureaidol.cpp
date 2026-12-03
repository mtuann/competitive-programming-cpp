// Problem: Mogohu-Rea Idol
// Judge: Codeforces
// Source URL: https://codeforces.com/problemset/problem/87/E
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/geometry/minkowski-sum/mogohureaidol/
//
// A hill h works exactly when 3h lies in A + B + C: the three altars have equal mass, so their
// center of mass is (a + b + c) / 3, and the set of reachable a + b + c IS the Minkowski sum of the
// three cities. Build the sum once, then answer each hill with one O(log n) point-in-convex query.
//
// Overflow, computed rather than guessed. Input coordinates are at most 5e8, so the sum of three
// cities and the scaled hill 3h both stay within 1.5e9: every cross product here is twice the area
// of a triangle inside a box of side S = 3e9, hence at most S^2 = 9.0e18. A signed 64-bit integer
// holds 9.22e18, so plain long long would still survive this problem - with 2.4% to spare. It would
// NOT survive a fourth city or a coordinate bound of 1e9, so the template uses __int128 throughout
// and this solution keeps it. (The template's stress test has a case with span 6e9, where a 64-bit
// cross product does lose the sign.)

#include <algorithm>
#include <cstdio>
#include <vector>

using namespace std;

using i128 = __int128_t;

struct Point {
    long long x, y;
};

bool operator==(const Point &a, const Point &b) { return a.x == b.x && a.y == b.y; }

Point operator+(const Point &a, const Point &b) { return {a.x + b.x, a.y + b.y}; }

Point operator-(const Point &a, const Point &b) { return {a.x - b.x, a.y - b.y}; }

// Both products below are formed from differences of coordinates, so they need __int128: see the
// bound in the header.
i128 cross(const Point &a, const Point &b) {
    return static_cast<i128>(a.x) * b.y - static_cast<i128>(a.y) * b.x;
}

i128 cross(const Point &a, const Point &b, const Point &c) { return cross(b - a, c - a); }

i128 dot(const Point &a, const Point &b) {
    return static_cast<i128>(a.x) * b.x + static_cast<i128>(a.y) * b.y;
}

// Twice the signed area (the shoelace sum): positive for counter-clockwise, negative for clockwise,
// zero for a degenerate polygon (a point, a segment, collinear vertices).
i128 twice_signed_area(const vector<Point> &poly) {
    i128 s = 0;
    for (size_t i = 0, n = poly.size(); i < n; ++i) s += cross(poly[i], poly[(i + 1) % n]);
    return s;
}

// Clockwise input is the single most common cause of a silently wrong sum, and detecting it costs
// one linear pass. A degenerate polygon has area 0 and is left alone: its order does not matter.
void ensure_ccw(vector<Point> &poly) {
    if (twice_signed_area(poly) < 0) reverse(poly.begin(), poly.end());
}

// Rotate so the polygon starts at its lowest vertex, ties broken by the smaller x. From that vertex
// the outgoing edge has angle in [0, 180), so walking counter-clockwise visits the edge directions in
// increasing angle order - the fact the whole merge rests on.
void rotate_lowest_vertex(vector<Point> &poly) {
    if (poly.empty()) return;
    size_t start = 0;
    for (size_t i = 1; i < poly.size(); ++i) {
        if (poly[i].y < poly[start].y || (poly[i].y == poly[start].y && poly[i].x < poly[start].x)) {
            start = i;
        }
    }
    rotate(poly.begin(), poly.begin() + static_cast<long>(start), poly.end());
}

// Drop repeated vertices and vertices in the middle of a straight edge, then normalize the start.
// Without this, two equal polygons described differently would not compare equal, and the merge would
// emit zero-length edges whose cross product is 0 with everything.
vector<Point> compress_convex_polygon(vector<Point> poly) {
    vector<Point> uniq;
    uniq.reserve(poly.size());
    for (const Point &p : poly) {
        if (uniq.empty() || !(uniq.back() == p)) uniq.push_back(p);
    }
    while (uniq.size() > 1 && uniq.front() == uniq.back()) uniq.pop_back();
    if (uniq.size() <= 2) {
        // A point or a segment: still normalize, so the answer does not depend on which end came
        // first in the input.
        rotate_lowest_vertex(uniq);
        return uniq;
    }

    vector<Point> out;
    out.reserve(uniq.size());
    for (const Point &p : uniq) {
        while (out.size() >= 2 && cross(out[out.size() - 2], out.back(), p) == 0 &&
               dot(out.back() - out[out.size() - 2], p - out.back()) >= 0) {
            out.pop_back();
        }
        out.push_back(p);
    }

    // The scan above never looks back across the start, so the wrap-around joint needs its own pass.
    bool changed = true;
    while (changed && out.size() >= 3) {
        changed = false;
        if (cross(out[out.size() - 2], out.back(), out[0]) == 0 &&
            dot(out.back() - out[out.size() - 2], out[0] - out.back()) >= 0) {
            out.pop_back();
            changed = true;
        }
        if (out.size() >= 3 && cross(out.back(), out[0], out[1]) == 0 &&
            dot(out[0] - out.back(), out[1] - out[0]) >= 0) {
            out.erase(out.begin());
            changed = true;
        }
    }
    rotate_lowest_vertex(out);
    return out;
}

// P + Q = { a + b : a in P, b in Q }. Both lists of edge directions are sorted by angle once the
// polygons start at their lowest vertex, so one merge produces the edge list of the sum.
vector<Point> minkowski_sum_convex(vector<Point> P, vector<Point> Q) {
    ensure_ccw(P);
    ensure_ccw(Q);
    P = compress_convex_polygon(P);
    Q = compress_convex_polygon(Q);
    if (P.empty() || Q.empty()) return {};  // the sum with the empty set is empty

    // Two sentinels each, so P[i + 1] is always readable and the walk can close the cycle.
    P.push_back(P[0]);
    P.push_back(P[1]);
    Q.push_back(Q[0]);
    Q.push_back(Q[1]);

    vector<Point> result;
    result.reserve(P.size() + Q.size());
    size_t i = 0, j = 0;
    while (i < P.size() - 2 || j < Q.size() - 2) {
        result.push_back(P[i] + Q[j]);
        i128 cr = cross(P[i + 1] - P[i], Q[j + 1] - Q[j]);
        // cr > 0: P's edge has the smaller angle; cr < 0: Q's; cr == 0: same direction, take both.
        if (cr >= 0 && i < P.size() - 2) ++i;
        if (cr <= 0 && j < Q.size() - 2) ++j;
    }
    return compress_convex_polygon(result);
}

// ---- the query side: point in a convex polygon in O(log n) -------------------------------------
// This is point_in_convex from templates/geometry/point-in-polygon.cpp, copied so the file stands
// alone. Returns 0 outside, 1 on the boundary, 2 strictly inside; the problem accepts the boundary.

bool on_segment(const Point &a, const Point &b, const Point &p) {
    if (cross(a, b, p) != 0) return false;
    return min(a.x, b.x) <= p.x && p.x <= max(a.x, b.x) && min(a.y, b.y) <= p.y &&
           p.y <= max(a.y, b.y);
}

int point_in_convex(const vector<Point> &poly, const Point &p) {
    int n = static_cast<int>(poly.size());
    if (n == 0) return 0;
    if (n == 1) return poly[0] == p ? 1 : 0;
    if (n == 2) return on_segment(poly[0], poly[1], p) ? 1 : 0;

    // The fan from poly[0]: outside the two extreme edges there is nothing to search.
    if (on_segment(poly[0], poly[1], p) || on_segment(poly[0], poly[n - 1], p)) return 1;
    if (cross(poly[0], poly[1], p) < 0 || cross(poly[0], poly[n - 1], p) > 0) return 0;

    int left = 1, right = n - 1;
    while (right - left > 1) {
        int mid = (left + right) / 2;
        if (cross(poly[0], poly[mid], p) >= 0) left = mid;
        else right = mid;
    }

    i128 c1 = cross(poly[0], poly[left], p);
    i128 c2 = cross(poly[left], poly[left + 1], p);
    i128 c3 = cross(poly[left + 1], poly[0], p);
    if (c2 == 0 && on_segment(poly[left], poly[left + 1], p)) return 1;
    return (c1 >= 0 && c2 >= 0 && c3 >= 0) ? 2 : 0;
}

int main() {
    vector<vector<Point>> city(3);
    for (int t = 0; t < 3; ++t) {
        int n;
        if (scanf("%d", &n) != 1) return 0;
        city[t].resize(n);
        for (int i = 0; i < n; ++i) scanf("%lld %lld", &city[t][i].x, &city[t][i].y);
    }

    // The statement promises counter-clockwise order, but ensure_ccw inside minkowski_sum_convex
    // checks it anyway: it costs one linear pass and removes a whole class of silent failures.
    vector<Point> total = minkowski_sum_convex(city[0], city[1]);
    total = minkowski_sum_convex(total, city[2]);

    int m;
    scanf("%d", &m);
    while (m--) {
        Point hill;
        scanf("%lld %lld", &hill.x, &hill.y);
        Point target{hill.x * 3, hill.y * 3};
        puts(point_in_convex(total, target) ? "YES" : "NO");
    }
    return 0;
}
