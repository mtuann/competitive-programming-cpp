// Stress test: segments_intersect / segments_cross_properly / line_intersection against an exact brute force
// that solves the line equations with integer fractions (no orientation signs, no bounding boxes).
// 1. Exhaustive: every choice of a, b, c, d in the 5 x 5 grid -2..2 (390 625 cases), degenerate segments
//    (a == b, c == d, both) included.
// 2. Random points up to 1e9 and near-collinear points at 1e9 (cross = -1, 0, 1 with products near 4e18).
// 3. Fixed cases from the page (the CSES sample, the counterexamples) and the overflow bounds it prints.
#define main template_demo_main
#include "segment-intersection-basic.cpp"
#undef main

#include <cassert>
#include <climits>
#include <random>

struct Br {
    bool meet, strict;
};

static i128 cr(i128 ax, i128 ay, i128 bx, i128 by) { return ax * by - ay * bx; }
static bool unit(i128 num, i128 den, bool open) {
    if (den < 0) num = -num, den = -den;
    return open ? (0 < num && num < den) : (0 <= num && num <= den);
}
static bool contains(Point a, Point b, Point p) {
    i128 rx = b.x - a.x, ry = b.y - a.y, px = p.x - a.x, py = p.y - a.y;
    if (rx == 0 && ry == 0) return px == 0 && py == 0;
    if (cr(rx, ry, px, py) != 0) return false;
    i128 dot = rx * px + ry * py;
    return 0 <= dot && dot <= rx * rx + ry * ry;
}
static Br brute(Point a, Point b, Point c, Point d) {
    i128 rx = b.x - a.x, ry = b.y - a.y, sx = d.x - c.x, sy = d.y - c.y, qx = c.x - a.x, qy = c.y - a.y;
    i128 den = cr(rx, ry, sx, sy);
    if (den != 0) {
        i128 tn = cr(qx, qy, sx, sy), un = cr(qx, qy, rx, ry);
        return {unit(tn, den, false) && unit(un, den, false), unit(tn, den, true) && unit(un, den, true)};
    }
    // parallel or degenerate: never a single interior crossing point
    return {contains(a, b, c) || contains(a, b, d) || contains(c, d, a) || contains(c, d, b), false};
}

// The bounding-box form (CP-Algorithms): the boxes overlap on both axes and neither segment has the other's
// endpoints strictly on one side. Shown on the page as an equivalent variant.
static bool overlap1(long long a, long long b, long long c, long long d) {
    if (a > b) swap(a, b);
    if (c > d) swap(c, d);
    return max(a, c) <= min(b, d);
}
static bool box_form(Point a, Point b, Point c, Point d) {
    return overlap1(a.x, b.x, c.x, d.x) && overlap1(a.y, b.y, c.y, d.y) &&
           sgn(cross(a, b, c)) * sgn(cross(a, b, d)) <= 0 && sgn(cross(c, d, a)) * sgn(cross(c, d, b)) <= 0;
}
// The sign test with <= 0 and no box check: wrong exactly on collinear, disjoint pairs.
static bool signs_only(Point a, Point b, Point c, Point d) {
    return sgn(cross(a, b, c)) * sgn(cross(a, b, d)) <= 0 && sgn(cross(c, d, a)) * sgn(cross(c, d, b)) <= 0;
}
static long long signs_only_wrong = 0;

static void check(Point a, Point b, Point c, Point d) {
    Br br = brute(a, b, c, d);
    assert(box_form(a, b, c, d) == br.meet);
    if (signs_only(a, b, c, d) != br.meet) {
        ++signs_only_wrong;
        assert(signs_only(a, b, c, d) && cross(a, b, c) == 0 && cross(a, b, d) == 0 && cross(c, d, a) == 0 && cross(c, d, b) == 0);
    }
    assert(segments_intersect(a, b, c, d) == br.meet);
    assert(segments_intersect(c, d, a, b) == br.meet);  // symmetric
    assert(segments_intersect(b, a, d, c) == br.meet);  // direction does not matter
    assert(segments_cross_properly(a, b, c, d) == br.strict);
    i128 nx, ny, den;
    bool ok = line_intersection(a, b, c, d, nx, ny, den);
    bool nondeg = !(a.x == b.x && a.y == b.y) && !(c.x == d.x && c.y == d.y);
    if (nondeg) {
        assert(ok == (cross(b - a, d - c) != 0));
        if (ok) {
            assert(den > 0);
            // (nx, ny) / den lies on both lines: cross(b - a, P - a) = 0 and cross(d - c, P - c) = 0
            assert(cr(b.x - a.x, b.y - a.y, nx - (i128)a.x * den, ny - (i128)a.y * den) == 0);
            assert(cr(d.x - c.x, d.y - c.y, nx - (i128)c.x * den, ny - (i128)c.y * den) == 0);
            // a proper crossing point lies strictly inside both bounding boxes
            if (br.strict) {
                assert((i128)min(a.x, b.x) * den <= nx && nx <= (i128)max(a.x, b.x) * den);
                assert((i128)min(c.y, d.y) * den <= ny && ny <= (i128)max(c.y, d.y) * den);
            }
        }
    }
}

int main() {
    long long cases = 0, yes = 0;
    for (int m = 0; m < 5 * 5 * 5 * 5 * 5 * 5 * 5 * 5; ++m) {
        int v[8], x = m;
        for (int &k : v) k = x % 5 - 2, x /= 5;
        Point a{v[0], v[1]}, b{v[2], v[3]}, c{v[4], v[5]}, d{v[6], v[7]};
        check(a, b, c, d);
        ++cases;
        yes += segments_intersect(a, b, c, d);
    }
    assert(cases == 390625);

    mt19937_64 rng(2190);
    const long long G = 1000000000;
    auto r = [&](long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); };
    for (int it = 0; it < 200000; ++it) {
        Point a{r(-G, G), r(-G, G)}, b{r(-G, G), r(-G, G)}, c{r(-G, G), r(-G, G)}, d{r(-G, G), r(-G, G)};
        check(a, b, c, d);
        // near-collinear: b - a = (q, q - 1), c = b - (m, m), cross(a, b, c) = -m
        long long q = r(G, 2 * G - 2), m = r(-1, 1);
        Point A{r(-G, -G + 1), r(-G, -G + 1)};
        Point B{A.x + q, A.y + q - 1};
        Point C{B.x - m, B.y - m};
        assert(cross(A, B, C) == -m);
        check(A, B, C, d);
        check(A, B, C, {C.x, C.y + 1});
    }

    // the CSES sample (ab = (1,1)-(5,3)): NO YES YES YES YES
    Point a{1, 1}, b{5, 3};
    assert(!segments_intersect(a, b, {1, 2}, {4, 3}));
    assert(segments_intersect(a, b, {1, 1}, {4, 3}));
    assert(segments_intersect(a, b, {2, 3}, {4, 1}));
    assert(segments_intersect(a, b, {2, 4}, {4, 1}));
    assert(segments_intersect(a, b, {3, 2}, {7, 4}));
    // the worked example's orientation values (printed on the page)
    assert(cross(a, b, {1, 2}) == 4 && cross(a, b, {4, 3}) == 2);
    assert(cross(Point{1, 2}, Point{4, 3}, a) == -3 && cross(Point{1, 2}, Point{4, 3}, b) == -1);
    assert(cross(a, b, {2, 4}) == 10 && cross(a, b, {4, 1}) == -6);
    assert(cross(Point{2, 4}, Point{4, 1}, a) == -9 && cross(Point{2, 4}, Point{4, 1}, b) == 7);
    assert(cross(a, b, {3, 2}) == 0 && cross(a, b, {7, 4}) == 0);
    // test 4 crosses at (13/4, 17/8) (t = 9/16 along ab)
    {
        i128 nx, ny, den;
        assert(line_intersection(a, b, {2, 4}, {4, 1}, nx, ny, den));
        assert(den == 16 && nx * 4 == 13 * den && ny * 8 == 17 * den);
    }
    // counterexamples: collinear but disjoint; sign test alone misses the collinear overlap of test 5
    assert(!segments_intersect(a, b, {7, 4}, {9, 5}));
    assert(!segments_cross_properly(a, b, {3, 2}, {7, 4}));
    // box test without the collinearity check: (2, 2) is inside the box of ab but not on ab
    assert(cross(a, b, {2, 2}) != 0 && !on_segment(a, b, {2, 2}));
    // degenerate segments
    assert(segments_intersect({2, 2}, {2, 2}, {0, 0}, {4, 4}));
    assert(!segments_intersect({5, 0}, {5, 0}, {0, 0}, {2, 0}));
    assert(segments_intersect({3, 3}, {3, 3}, {3, 3}, {3, 3}));

    // overflow bounds printed on the page: shared-vertex cross <= 4C^2, two free vectors <= 8C^2
    const long long C = G;
    assert(cross(Point{-C, -C}, Point{C, -C}, Point{C, C}) == (i128)4 * C * C);
    assert(cross(Point{2 * C, 2 * C}, Point{-2 * C, 2 * C}) == (i128)8 * C * C);
    assert((i128)4 * C * C <= (i128)LLONG_MAX && (i128)8 * C * C <= (i128)LLONG_MAX);
    const long long L4 = 1518500249, L8 = 1073741823;  // largest C with 4C^2, 8C^2 <= LLONG_MAX
    assert((i128)4 * L4 * L4 <= LLONG_MAX && (i128)4 * (L4 + 1) * (L4 + 1) > LLONG_MAX);
    assert((i128)8 * L8 * L8 <= LLONG_MAX && (i128)8 * (L8 + 1) * (L8 + 1) > LLONG_MAX);

    // intersection point numerators <= 24 C^3: fit __int128 up to C = 1 921 023 757 551 (the page's ~1.9e12)
    const i128 I128_MAX = (i128)(((unsigned __int128)1 << 127) - 1);
    const i128 L24 = 1921023757551LL;
    assert(24 * L24 * L24 * L24 <= I128_MAX && (I128_MAX - 24 * L24 * L24 * L24) < 24 * (3 * L24 * L24 + 3 * L24 + 1));
    static_assert(sizeof(Point) == 16, "four points = 64 bytes (memory row on the page)");

    cout << "segment-intersection-basic: " << cases << " grid cases (" << yes << " intersecting) + random OK\n";
    return 0;
}
