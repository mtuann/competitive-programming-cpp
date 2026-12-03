// Stress test for shoelace-area.cpp. twice_signed_area against Pick's theorem with brute-force lattice counting
// (2A = 2I + B - 2, I and B counted point by point with an angle-sum winding number) on random small simple
// polygons; boundary_points against counting lattice points on every edge; the sign (counter-clockwise > 0,
// reversed order negates), cyclic shifts and translations; exact values at |x|, |y| = 1e9; the 18-vertex spiral
// whose running sum passes LLONG_MAX although its final 2A fits; print_area_exact output.
#define main template_demo_main
#include "shoelace-area.cpp"
#undef main

#include <cassert>
#include <climits>
#include <cmath>
#include <random>

static_assert(sizeof(Point) == 16, "a vertex is 16 bytes (memory numbers on the topic page)");
#include <sstream>

static i128 orient(const Point &a, const Point &b, const Point &c) {
    return (i128)(b.x - a.x) * (c.y - a.y) - (i128)(b.y - a.y) * (c.x - a.x);
}
static bool on_seg(const Point &a, const Point &b, const Point &p) {
    // collinear and p between a and b: (a - p) . (b - p) <= 0
    return orient(a, b, p) == 0 && (i128)(a.x - p.x) * (b.x - p.x) + (i128)(a.y - p.y) * (b.y - p.y) <= 0;
}
static bool seg_touch(const Point &a, const Point &b, const Point &c, const Point &d) {
    i128 d1 = orient(a, b, c), d2 = orient(a, b, d), d3 = orient(c, d, a), d4 = orient(c, d, b);
    if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) return true;
    return on_seg(a, b, c) || on_seg(a, b, d) || on_seg(c, d, a) || on_seg(c, d, b);
}
// simple: distinct vertices, non-adjacent edges disjoint, adjacent edges share only their common vertex.
static bool simple(const vector<Point> &p) {
    int n = p.size();
    if (n < 3) return false;
    for (int i = 0; i < n; ++i)
        for (int j = i + 1; j < n; ++j)
            if (p[i].x == p[j].x && p[i].y == p[j].y) return false;
    for (int i = 0; i < n; ++i) {
        const Point &a = p[(i + n - 1) % n], &b = p[i], &c = p[(i + 1) % n];
        if (orient(a, b, c) == 0 && (i128)(a.x - b.x) * (c.x - b.x) + (i128)(a.y - b.y) * (c.y - b.y) > 0) return false;
    }
    for (int i = 0; i < n; ++i)
        for (int j = i + 1; j < n; ++j) {
            if (j == i + 1 || (i == 0 && j == n - 1)) continue;
            if (seg_touch(p[i], p[(i + 1) % n], p[j], p[(j + 1) % n])) return false;
        }
    // not all collinear
    for (int k = 2; k < n; ++k)
        if (orient(p[0], p[1], p[k]) != 0) return true;
    return false;
}
// winding number by summing signed angles (small coordinates only).
static int winding(const vector<Point> &p, const Point &q) {
    long double s = 0;
    int n = p.size();
    for (int i = 0; i < n; ++i) {
        const Point &a = p[i], &b = p[(i + 1) % n];
        long double ax = a.x - q.x, ay = a.y - q.y, bx = b.x - q.x, by = b.y - q.y;
        s += atan2l(ax * by - ay * bx, ax * bx + ay * by);
    }
    return (int)llroundl(s / (2 * acosl(-1.0L)));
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

static void check_small(const vector<Point> &p) {
    i128 a2 = twice_signed_area(p);
    long long lo_x = LLONG_MAX, hi_x = LLONG_MIN, lo_y = LLONG_MAX, hi_y = LLONG_MIN;
    for (auto &q : p) lo_x = min(lo_x, q.x), hi_x = max(hi_x, q.x), lo_y = min(lo_y, q.y), hi_y = max(hi_y, q.y);
    long long I = 0, B = 0;
    int n = p.size();
    for (long long x = lo_x; x <= hi_x; ++x)
        for (long long y = lo_y; y <= hi_y; ++y) {
            Point q{x, y};
            bool bd = false;
            for (int i = 0; i < n && !bd; ++i) bd = on_seg(p[i], p[(i + 1) % n], q);
            if (bd) ++B;
            else if (winding(p, q) != 0) ++I;
        }
    i128 abs2 = a2 < 0 ? -a2 : a2;
    assert(abs2 == 2 * I + B - 2);                    // Pick's theorem
    assert(boundary_points(p) == B);
    vector<Point> r(p.rbegin(), p.rend());
    assert(twice_signed_area(r) == -a2);
    for (int s = 1; s < n; ++s) {
        vector<Point> sh(p.begin() + s, p.end());
        sh.insert(sh.end(), p.begin(), p.begin() + s);
        assert(twice_signed_area(sh) == a2);
    }
    long long dx = rnd(-1000000, 1000000), dy = rnd(-1000000, 1000000);
    vector<Point> t = p;
    for (auto &q : t) q.x += dx, q.y += dy;
    assert(twice_signed_area(t) == a2);
    // sign: a2 > 0 iff counter-clockwise, i.e. iff an inside point has winding number +1. Scale by 4 (Pick: then I >= 3) and find a point with winding != 0.
    vector<Point> d2 = p;
    for (auto &q : d2) q.x *= 4, q.y *= 4;
    for (long long x = 4 * lo_x; x <= 4 * hi_x; ++x)
        for (long long y = 4 * lo_y; y <= 4 * hi_y; ++y) {
            bool bd = false;
            for (int i = 0; i < n && !bd; ++i) bd = on_seg(d2[i], d2[(i + 1) % n], Point{x, y});
            if (bd) continue;
            int w = winding(d2, Point{x, y});
            if (w != 0) {
                assert(w == (a2 > 0 ? 1 : -1));
                return;
            }
        }
    assert(false);  // the polygon scaled by 4 has an interior lattice point
}

static string printed(i128 a2) {
    stringstream ss;
    auto *old = cout.rdbuf(ss.rdbuf());
    print_area_exact(a2);
    cout.rdbuf(old);
    return ss.str();
}

int main() {
    // worked example of the topic page (CSES 2191 sample): 2A = 16, terms -2, 14, 7, -3.
    vector<Point> sample = {{1, 1}, {4, 2}, {3, 5}, {1, 4}};
    assert(twice_signed_area(sample) == 16);
    check_small(sample);
    assert(printed(16) == "8.0" && printed(-7) == "3.5" && printed(0) == "0.0" && printed(1) == "0.5");

    for (int it = 0; it < 3000; ++it) check_small(random_simple((int)rnd(3, 9), (int)rnd(2, 7)));

    // |x|, |y| = 1e9: the largest simple polygon in the box, 2A = 8e18 (fits long long, LLONG_MAX ~ 9.22e18).
    const long long C = 1000000000;
    vector<Point> box = {{-C, -C}, {C, -C}, {C, C}, {-C, C}};
    assert(twice_signed_area(box) == (i128)8000000000000000000LL);
    assert(boundary_points(box) == 8 * C);
    // a 2 x 2 square far from the origin: every term is about 2e18, the sum is 8.
    vector<Point> far = {{C - 2, C - 2}, {C, C - 2}, {C, C}, {C - 2, C}};
    assert(twice_signed_area(far) == 8);

    // the spiral strip of the topic page: simple, 18 vertices, 2A = 1.47e18, but the running sum reaches 1.438e19.
    vector<Point> sp = {{-1000000000, -1000000000}, {1000000000, -1000000000}, {1000000000, 1000000000},
                        {-1000000000, 1000000000},  {-1000000000, -900000000},  {900000000, -900000000},
                        {900000000, 900000000},     {-900000000, 900000000},    {-900000000, -800000000},
                        {-850000000, -750000000},   {-850000000, 850000000},    {850000000, 850000000},
                        {850000000, -850000000},    {-950000000, -850000000},   {-950000000, 950000000},
                        {950000000, 950000000},     {950000000, -950000000},    {-950000000, -950000000}};
    assert(sp.size() == 18 && simple(sp));
    assert(twice_signed_area(sp) == (i128)1470000000000000000LL);
    i128 run = 0, peak = 0;
    for (int i = 0; i < 18; ++i) {
        const Point &a = sp[i], &b = sp[(i + 1) % 18];
        run += (i128)a.x * b.y - (i128)a.y * b.x;
        peak = max(peak, run < 0 ? -run : run);
    }
    assert(peak == (i128)14380000000000000000ULL);
    assert(peak > (i128)LLONG_MAX);

    cout << "shoelace-area: all tests passed\n";
    return 0;
}
