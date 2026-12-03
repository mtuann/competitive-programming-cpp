// Template: Minkowski sum of two convex polygons by merging their edge vectors in angle order.
// Signal: "pick one point from each convex region" / "translate one convex body until it touches
//         another" / "does this vector move B into A" - every such question is one membership test
//         against P + Q or P + (-Q).
// Assumes: integer coordinates; each polygon is convex and given in boundary order WITHOUT repeating
//          the first vertex (either orientation: ensure_ccw fixes clockwise input). Repeated and
//          collinear vertices are fine, compress_convex_polygon removes them. A 1- or 2-vertex input
//          (a point, a segment) is a legal convex set and is handled.
//          Overflow, computed rather than guessed: every cross product below is twice the area of a
//          triangle whose three corners lie in the polygon's bounding box, so with a coordinate span
//          S it is at most S^2 (checked on a grid: the bound is attained). Summing k polygons with
//          |x|, |y| <= C gives S = 2*k*C. At Codeforces 87E's limits (C = 5e8, k = 3) that is
//          S = 3e9 and S^2 = 9.0e18 - which still FITS a signed 64-bit integer, with 2.4% to spare.
//          One more city, or C = 1e9, and it does not. __int128 costs nothing here and removes the
//          question entirely; it stays exact while S <= 1.3e19.
// Exposes: ensure_ccw(poly), rotate_lowest_vertex(poly), compress_convex_polygon(poly),
//          minkowski_sum_convex(P, Q). The result is convex, counter-clockwise, free of collinear
//          vertices and rotated to start at its lowest (y, then x) vertex, so two sums built in a
//          different order compare equal element by element.
// Complexity: O(|P| + |Q|) time and memory after the two inputs are normalized.
// Main trap: the merge is only valid because, starting from the lowest vertex, the edge directions of
//            a convex polygon are sorted by angle and every turn is less than 180 degrees. Feed it a
//            non-convex polygon, or a clockwise one you forgot to flip, and it silently returns a
//            wrong polygon instead of failing.
// Demo output: 5 vertices of the sum of the unit square and a triangle, starting at (0, 0).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/geometry/minkowski-sum/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/geometry/minkowski-sum/mogohureaidol/

#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

using i128 = __int128_t;

struct Point {
    long long x, y;
};

bool operator==(const Point &a, const Point &b) { return a.x == b.x && a.y == b.y; }

Point operator+(const Point &a, const Point &b) { return {a.x + b.x, a.y + b.y}; }

Point operator-(const Point &a, const Point &b) { return {a.x - b.x, a.y - b.y}; }

// __int128 by default: at Codeforces 87E's limits a 64-bit cross product still fits, but only just
// (9.0e18 against 9.22e18), and one more polygon in the sum breaks it. See the bound in the header.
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

int main() {
    vector<Point> square = {{0, 0}, {1, 0}, {1, 1}, {0, 1}};
    vector<Point> triangle = {{0, 0}, {2, 0}, {0, 2}};
    vector<Point> sum = minkowski_sum_convex(square, triangle);
    cout << sum.size() << '\n';
    for (const Point &p : sum) cout << p.x << ' ' << p.y << '\n';
    return 0;
}
