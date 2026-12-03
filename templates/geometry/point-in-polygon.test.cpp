// Stress test for point-in-polygon.cpp. point_in_polygon against a brute force (boundary: collinear and
// (a - p) . (b - p) <= 0; inside: angle-sum winding number != 0) for every lattice point around random small simple
// polygons (both orientations, collinear consecutive vertices); the same answers after scaling by 1e8 (|x|, |y| up
// to 9e8); point_in_convex against point_in_polygon on random strictly convex polygons (every start vertex);
// fixed cases: the half-open rule at pass-through, peak and valley vertices, rays along horizontal edges,
// the corners of the 1e9 box.
#define main template_demo_main
#include "point-in-polygon.cpp"
#undef main

#include <cassert>
#include <cmath>
#include <random>

static_assert(sizeof(Point) == 16, "a vertex is 16 bytes (memory numbers on the topic page)");

static bool on_seg(const Point &a, const Point &b, const Point &p) {
    return cross(a, b, p) == 0 && (i128)(a.x - p.x) * (b.x - p.x) + (i128)(a.y - p.y) * (b.y - p.y) <= 0;
}
static bool seg_touch(const Point &a, const Point &b, const Point &c, const Point &d) {
    i128 d1 = cross(a, b, c), d2 = cross(a, b, d), d3 = cross(c, d, a), d4 = cross(c, d, b);
    if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) return true;
    return on_seg(a, b, c) || on_seg(a, b, d) || on_seg(c, d, a) || on_seg(c, d, b);
}
// simple, allowing a vertex in the middle of a straight angle (collinear consecutive vertices).
static bool simple(const vector<Point> &p) {
    int n = p.size();
    for (int i = 0; i < n; ++i)
        for (int j = i + 1; j < n; ++j)
            if (p[i].x == p[j].x && p[i].y == p[j].y) return false;
    for (int i = 0; i < n; ++i) {
        const Point &a = p[(i + n - 1) % n], &b = p[i], &c = p[(i + 1) % n];
        if (cross(a, b, c) == 0 && (i128)(a.x - b.x) * (c.x - b.x) + (i128)(a.y - b.y) * (c.y - b.y) > 0) return false;
    }
    for (int i = 0; i < n; ++i)
        for (int j = i + 1; j < n; ++j) {
            if (j == i + 1 || (i == 0 && j == n - 1)) continue;
            if (seg_touch(p[i], p[(i + 1) % n], p[j], p[(j + 1) % n])) return false;
        }
    for (int k = 2; k < n; ++k)
        if (cross(p[0], p[1], p[k]) != 0) return true;
    return false;
}
static int brute(const vector<Point> &p, const Point &q) {
    int n = p.size();
    for (int i = 0; i < n; ++i)
        if (on_seg(p[i], p[(i + 1) % n], q)) return 1;
    long double s = 0;
    for (int i = 0; i < n; ++i) {
        long double ax = p[i].x - q.x, ay = p[i].y - q.y, bx = p[(i + 1) % n].x - q.x, by = p[(i + 1) % n].y - q.y;
        s += atan2l(ax * by - ay * bx, ax * bx + ay * by);
    }
    return llroundl(s / (2 * acosl(-1.0L))) != 0 ? 2 : 0;
}

mt19937_64 rng(20261202);
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

static vector<Point> random_simple(int n, int c) {
    while (true) {
        vector<Point> p(n);
        for (auto &q : p) q = {rnd(-c, c), rnd(-c, c)};
        double cx = 0, cy = 0;
        for (auto &q : p) cx += q.x, cy += q.y;
        cx /= n, cy /= n;
        sort(p.begin(), p.end(), [&](const Point &a, const Point &b) {
            return atan2(a.y - cy, a.x - cx) < atan2(b.y - cy, b.x - cx);
        });
        if (rng() % 2) reverse(p.begin(), p.end());
        if (simple(p)) return p;
    }
}

// strictly convex hull, counter-clockwise (monotone chain, collinear points dropped).
static vector<Point> hull(vector<Point> p) {
    sort(p.begin(), p.end(), [](const Point &a, const Point &b) { return a.x != b.x ? a.x < b.x : a.y < b.y; });
    p.erase(unique(p.begin(), p.end(), [](const Point &a, const Point &b) { return a.x == b.x && a.y == b.y; }), p.end());
    if (p.size() < 3) return {};
    vector<Point> h(2 * p.size());
    int k = 0;
    for (size_t i = 0; i < p.size(); ++i) {
        while (k >= 2 && cross(h[k - 2], h[k - 1], p[i]) <= 0) --k;
        h[k++] = p[i];
    }
    for (int i = (int)p.size() - 2, t = k + 1; i >= 0; --i) {
        while (k >= t && cross(h[k - 2], h[k - 1], p[i]) <= 0) --k;
        h[k++] = p[i];
    }
    h.resize(k - 1);
    return h;
}

int main() {
    // the topic page's worked example (CSES 2192 sample): INSIDE, OUTSIDE, BOUNDARY.
    vector<Point> sample = {{1, 1}, {4, 2}, {3, 5}, {1, 4}};
    assert(point_in_polygon(sample, {2, 3}) == 2);
    assert(point_in_polygon(sample, {3, 1}) == 0);
    assert(point_in_polygon(sample, {1, 3}) == 1);

    // half-open rule. Diamond: the ray from the centre passes through the vertex (3, 0) (one neighbour below, one
    // above): one crossing. Counting both edges there would give 2 (the page's counterexample).
    vector<Point> diamond = {{0, -3}, {3, 0}, {0, 3}, {-3, 0}};
    assert(point_in_polygon(diamond, {0, 0}) == 2);
    // a peak: the ray from (-1, 3) touches the top vertex (2, 3) of the triangle: no crossing, outside.
    vector<Point> tri = {{0, 0}, {4, 0}, {2, 3}};
    assert(point_in_polygon(tri, {-1, 3}) == 0 && point_in_polygon(tri, {2, 3}) == 1);
    // a valley (the engine demo's example): the ray from (2, 3) touches the notch vertex (4, 3): inside.
    vector<Point> notch = {{0, 0}, {7, 0}, {7, 6}, {4, 3}, {1, 6}};
    assert(point_in_polygon(notch, {2, 3}) == 2 && point_in_polygon(notch, {4, 3}) == 1);
    assert(point_in_polygon(notch, {4, 4}) == 0);
    // rays along horizontal edges, collinear points beyond an edge.
    vector<Point> sq = {{0, 0}, {4, 0}, {4, 4}, {0, 4}};
    assert(point_in_polygon(sq, {-1, 0}) == 0 && point_in_polygon(sq, {-1, 4}) == 0);
    assert(point_in_polygon(sq, {2, 0}) == 1 && point_in_polygon(sq, {5, 0}) == 0 && point_in_polygon(sq, {0, 0}) == 1);
    // the 1e9 box: corners, edge points, centre (cross products up to 4e18).
    const long long C = 1000000000;
    vector<Point> box = {{-C, -C}, {C, -C}, {C, C}, {-C, C}};
    assert(point_in_polygon(box, {C, C}) == 1 && point_in_polygon(box, {-C, 0}) == 1);
    assert(point_in_polygon(box, {0, 0}) == 2 && point_in_polygon(box, {C - 1, -C + 1}) == 2);
    assert(point_in_convex(box, {C, C}) == 1 && point_in_convex(box, {0, 0}) == 2 && point_in_convex(box, {C, C - 1}) == 1);
    // a thin triangle across the box: (C - 1, C - 2) misses the lower edge by 1 / (2C) in y.
    vector<Point> thin = {{-C, -C}, {C, C - 1}, {C, C}};
    assert(point_in_polygon(thin, {0, 0}) == 1 && point_in_polygon(thin, {1, 0}) == 0);
    assert(point_in_polygon(thin, {C - 1, C - 2}) == 0 && point_in_polygon(thin, {C, C - 1}) == 1);
    assert(point_in_polygon(thin, {-C + 2, -C + 1}) == 0 && point_in_polygon(thin, {C - 1, C - 1}) == 1);

    int checked = 0;
    for (int it = 0; it < 2000; ++it) {
        int c = (int)rnd(2, 6);
        vector<Point> p = random_simple((int)rnd(3, 9), c);
        if (rng() % 3 == 0) {  // insert a vertex in the middle of an edge whose midpoint is a lattice point
            int i = (int)rnd(0, (int)p.size() - 1), j = (i + 1) % p.size();
            if ((p[i].x + p[j].x) % 2 == 0 && (p[i].y + p[j].y) % 2 == 0)
                p.insert(p.begin() + i + 1, Point{(p[i].x + p[j].x) / 2, (p[i].y + p[j].y) / 2});
        }
        const long long K = 100000000;
        vector<Point> big = p;
        for (auto &q : big) q.x *= K, q.y *= K;
        vector<Point> rev(p.rbegin(), p.rend());
        for (long long x = -c - 1; x <= c + 1; ++x)
            for (long long y = -c - 1; y <= c + 1; ++y) {
                int want = brute(p, {x, y});
                assert(point_in_polygon(p, {x, y}) == want);
                assert(point_in_polygon(rev, {x, y}) == want);
                assert(point_in_polygon(big, {x * K, y * K}) == want);
                ++checked;
            }
    }
    for (int it = 0; it < 2000; ++it) {
        int c = (int)rnd(1, 8);
        vector<Point> pts((size_t)rnd(3, 12));
        for (auto &q : pts) q = {rnd(-c, c), rnd(-c, c)};
        vector<Point> h = hull(pts);
        if (h.size() < 3) continue;
        for (size_t s = 0; s < h.size(); ++s) {
            vector<Point> r(h.begin() + s, h.end());
            r.insert(r.end(), h.begin(), h.begin() + s);
            for (long long x = -c - 1; x <= c + 1; ++x)
                for (long long y = -c - 1; y <= c + 1; ++y) assert(point_in_convex(r, {x, y}) == point_in_polygon(r, {x, y}));
        }
    }
    assert(checked > 100000);
    cout << "point-in-polygon: all tests passed\n";
    return 0;
}
