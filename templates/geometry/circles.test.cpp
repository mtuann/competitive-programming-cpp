// Stress test for circles.cpp:
//  1. circle_line_count against the discriminant of the quadratic in the line parameter (a different integer
//     formula); circle_line points lie on the circle and on the line, in the order of a -> b;
//  2. tangent_count against a floating classification away from equality, and against exact tangencies built
//     from Pythagorean triples up to 1e9 (touching, one unit apart, one unit overlapping); the double trap pair
//     (0, 0, 5e8), (1e9, 1, 5e8) has 4 tangents;
//  3. circle_circle against the radical line (count and points), every point on both circles;
//  4. tangents_from_point and common_tangents: every touching point is on its circle, every line is at distance
//     rA from A.c and rB from B.c, the counts match tangent_count; the AOJ CGL_7_F and CGL_7_G samples; a circle
//     of radius 0 (a point) has 2, 1 or 0 common tangents with a circle and 1 with another point;
//  5. circumcircle and incircle: equal distances to the vertices / to the side lines; AOJ CGL_7_B and CGL_7_C samples;
//  6. circle_circle_area against the classical acos formula; AOJ CGL_7_I samples;
//  7. circle_polygon_area against a numerical integration over x (substitution x = r sin t, Simpson on the
//     pieces between breakpoints) on random simple polygons; AOJ CGL_7_H samples; polygon inside / disc inside.
#define main template_demo_main
#include "circles.cpp"
#undef main

#include <cassert>
#include <random>

mt19937_64 trng(20261204);
ll rnd(ll lo, ll hi) { return lo + (ll)(trng() % (unsigned long long)(hi - lo + 1)); }
bool near(ld a, ld b, ld tol) { return fabsl(a - b) <= tol * max((ld)1, max(fabsl(a), fabsl(b))); }
ld distf(const PointF &a, const PointF &b) { return sqrtl(dotf(a - b, a - b)); }
// |p - c| = r up to tol times the scale of the scene (rounding is relative to the largest coordinate, not to r)
bool on_circle(const Circle &C, const PointF &p, ld tol, ld scale = 0) {
    scale = max({scale, (ld)C.r, fabsl((ld)C.c.x), fabsl((ld)C.c.y), (ld)1});
    return fabsl(distf(p, to_f(C.c)) - C.r) <= tol * scale;
}
// distance from p to the line through a, b (a != b)
ld line_dist(const PointF &a, const PointF &b, const PointF &p) { return fabsl(crossf(b - a, p - a)) / distf(a, b); }

// ---- 1. circle and line ----
int brute_line_count(const Circle &C, Point a, Point b) {
    // |a + t w - c|^2 = r^2: w2 t^2 + 2 B t + (|a - c|^2 - r^2) = 0, quarter discriminant B^2 - w2 (|a - c|^2 - r^2)
    Point w = b - a, e = a - C.c;
    i128 B = dot(e, w), q = B * B - norm2(w) * (norm2(e) - (i128)C.r * C.r);
    return q > 0 ? 2 : q == 0 ? 1 : 0;
}

void test_line(ll R) {
    Circle C{{rnd(-R, R), rnd(-R, R)}, rnd(1, R)};
    Point a{rnd(-R, R), rnd(-R, R)}, b{rnd(-R, R), rnd(-R, R)};
    if (a.x == b.x && a.y == b.y) return;
    int k = circle_line_count(C, a, b);
    assert(k == brute_line_count(C, a, b));
    vector<PointF> p = circle_line(C, a, b);
    assert((int)p.size() == k);
    for (auto &q : p) {
        assert(on_circle(C, q, 1e-9));
        assert(line_dist(to_f(a), to_f(b), q) <= 1e-9 * max((ld)1, (ld)C.r));
    }
    if (k == 2) assert(dotf(p[1] - p[0], to_f(b - a)) > 0);
}

// ---- 2 and 3. two circles ----
int brute_tangent_count_float(const Circle &A, const Circle &B, bool &sure) {
    ld d = sqrtl((ld)norm2(B.c - A.c)), s = A.r + B.r, t = fabsl((ld)(A.r - B.r));
    sure = fabsl(d - s) > 1e-6 && fabsl(d - t) > 1e-6;
    return d > s ? 4 : d > t ? 2 : 0;
}

// Points of A on the radical line 2 v . y = d2 + rA^2 - rB^2 (y = x - A.c): count from (2 rA |v|)^2 vs m^2.
int radical_count(const Circle &A, const Circle &B) {
    Point v = B.c - A.c;
    i128 d2 = norm2(v), m = d2 + (i128)A.r * A.r - (i128)B.r * B.r, lhs = m * m, rhs = 4 * (i128)A.r * A.r * d2;
    return lhs < rhs ? 2 : lhs == rhs ? 1 : 0;
}

void check_pair(const Circle &A, const Circle &B, ld tol) {
    int t = tangent_count(A, B), c = circle_case(A, B);
    ld sc = max({(ld)A.r, (ld)B.r, fabsl((ld)A.c.x), fabsl((ld)A.c.y), fabsl((ld)B.c.x), fabsl((ld)B.c.y), (ld)1});
    vector<PointF> p = circle_circle(A, B);
    if (t == -1) {
        assert(p.empty() && common_tangents(A, B).empty());
        return;
    }
    static const int pts_of[5] = {0, 1, 2, 1, 0};
    assert((int)p.size() == pts_of[c]);
    if (!(A.c.x == B.c.x && A.c.y == B.c.y)) assert(radical_count(A, B) == pts_of[c]);
    for (auto &q : p) assert(on_circle(A, q, tol, sc) && on_circle(B, q, tol, sc));
    if (p.size() == 2) assert(crossf(to_f(B.c - A.c), p[0] - to_f(A.c)) > 0);  // first point left of A -> B
    auto tg = common_tangents(A, B);
    assert((int)tg.size() == t);
    for (auto &[pa, pb] : tg) {
        assert(on_circle(A, pa, tol, sc) && on_circle(B, pb, tol, sc));
        PointF a2 = pa, b2 = pb;
        if (distf(pa, pb) < 1e-9 * sc) b2 = pa + perp(pa - to_f(A.c));  // touching point: tangent direction
        assert(fabsl(line_dist(a2, b2, to_f(A.c)) - A.r) <= tol * sc);
        assert(fabsl(line_dist(a2, b2, to_f(B.c)) - B.r) <= tol * sc);
    }
    for (size_t i = 0; i < tg.size(); ++i)                 // all different lines
        for (size_t j = i + 1; j < tg.size(); ++j) assert(distf(tg[i].first, tg[j].first) > 1e-9 || distf(tg[i].second, tg[j].second) > 1e-9);
}

void test_pair(ll R) {
    Circle A{{rnd(-R, R), rnd(-R, R)}, rnd(1, R)}, B{{rnd(-R, R), rnd(-R, R)}, rnd(1, R)};
    bool sure;
    int f = brute_tangent_count_float(A, B, sure);
    int t = tangent_count(A, B);
    if (sure && t != -1) assert(t == f);
    check_pair(A, B, 1e-9);
}

// Pythagorean pairs: centers (0, 0) and (3k, 4k), d = 5k exactly.
void test_exact_large() {
    for (ll k : {1LL, 7LL, 1000LL, 199999999LL}) {
        ll d = 5 * k, ra = d / 3 + 1;
        Circle A{{0, 0}, ra}, B{{3 * k, 4 * k}, d - ra};
        assert(tangent_count(A, B) == 3);
        check_pair(A, B, 1e-12);
        B.r = d - ra - 1;
        assert(tangent_count(A, B) == 4);
        B.r = d - ra + 1;
        assert(tangent_count(A, B) == 2);
        check_pair(A, B, 1e-12);
        Circle big{{0, 0}, d + 7}, small{{3 * k, 4 * k}, 7};      // touching inside: d = rbig - rsmall
        assert(tangent_count(big, small) == 1 && tangent_count(small, big) == 1);
        check_pair(big, small, 1e-12);
        small.r = 6;
        assert(tangent_count(big, small) == 0 && circle_circle(big, small).empty());
        small.r = 8;
        assert(tangent_count(big, small) == 2);
    }
    // the double trap: d^2 = 1e18 + 1, (rA + rB)^2 = 1e18; a double sees them equal
    Circle A{{0, 0}, 500000000}, B{{1000000000, 1}, 500000000};
    assert(tangent_count(A, B) == 4 && circle_circle(A, B).empty());
    assert((double)norm2(B.c - A.c) == 1e18);
    // concentric and equal circles
    assert(tangent_count(Circle{{3, 3}, 2}, Circle{{3, 3}, 5}) == 0);
    assert(tangent_count(Circle{{3, 3}, 5}, Circle{{3, 3}, 5}) == -1);
    // circle and line at 1e9: tangent x = 1e9 to the circle of radius 1e9 at the origin, and one unit inside
    Circle C{{0, 0}, 1000000000};
    assert(circle_line_count(C, {1000000000, -5}, {1000000000, 7}) == 1);
    assert(circle_line_count(C, {999999999, -5}, {999999999, 7}) == 2);
    assert(circle_line_count(C, {-1000000000, 1000000000}, {1000000000, -1000000000}) == 2);
    assert(circle_line_count(Circle{{0, 0}, 5}, {-1, 7}, {7, 1}) == 1);  // tangent at (3, 4)
}

// Radius 0: a point. Its tangents pass through it, so the outer and inner pairs coincide: 2 lines from a point
// outside the circle, 1 from a point on it, 0 from inside, 1 through two different points. The common points
// still follow circle_case (4: none, 3: the point itself).
void test_radius_zero() {
    Circle A{{0, 0}, 5};
    assert(tangent_count(A, Circle{{10, 0}, 0}) == 2 && common_tangents(A, Circle{{10, 0}, 0}).size() == 2);
    assert(tangent_count(A, Circle{{3, 4}, 0}) == 1 && common_tangents(A, Circle{{3, 4}, 0}).size() == 1);
    assert(tangent_count(A, Circle{{1, 1}, 0}) == 0 && common_tangents(A, Circle{{1, 1}, 0}).empty());
    assert(tangent_count(Circle{{10, 0}, 0}, A) == 2 && tangent_count(Circle{{3, 4}, 0}, A) == 1);
    assert(circle_case(A, Circle{{10, 0}, 0}) == 4 && circle_circle(A, Circle{{10, 0}, 0}).empty());
    auto on = circle_circle(A, Circle{{3, 4}, 0});
    assert(on.size() == 1 && near(on[0].x, 3, 1e-15) && near(on[0].y, 4, 1e-15));
    assert(tangent_count(Circle{{1, 2}, 0}, Circle{{4, 6}, 0}) == 1 && common_tangents(Circle{{1, 2}, 0}, Circle{{4, 6}, 0}).size() == 1);
    assert(tangent_count(Circle{{1, 2}, 0}, Circle{{1, 2}, 0}) == -1);
    mt19937_64 zr(7);                                   // own generator: the main stream stays as it was
    auto z = [&](ll lo, ll hi) { return lo + (ll)(zr() % (unsigned long long)(hi - lo + 1)); };
    for (int it = 0; it < 20000; ++it) {
        Circle C{{z(-6, 6), z(-6, 6)}, z(1, 6)}, P{{z(-12, 12), z(-12, 12)}, 0};
        int t = tangent_count(C, P);
        assert(t == (int)tangents_from_point(C, P.c).size() && t == tangent_count(P, C));
        assert((int)common_tangents(P, C).size() == t);
        check_pair(C, P, 1e-12);                           // the lines are tangent to C, pass through P, all different
    }
}

// ---- 4. tangents from a point ----
void test_point(ll R) {
    Circle C{{rnd(-R, R), rnd(-R, R)}, rnd(1, R)};
    Point p{rnd(-2 * R, 2 * R), rnd(-2 * R, 2 * R)};
    i128 d2 = norm2(p - C.c), r2 = (i128)C.r * C.r;
    vector<PointF> t = tangents_from_point(C, p);
    assert((int)t.size() == (d2 > r2 ? 2 : d2 == r2 ? 1 : 0));
    for (auto &q : t) {
        assert(on_circle(C, q, 1e-9));
        assert(fabsl(dotf(q - to_f(C.c), q - to_f(p))) <= 1e-8 * max((ld)1, (ld)d2));  // radius _|_ tangent
    }
}

// ---- 5. triangle circles ----
void test_triangle(ll R) {
    Point a{rnd(-R, R), rnd(-R, R)}, b{rnd(-R, R), rnd(-R, R)}, c{rnd(-R, R), rnd(-R, R)};
    if (cross(b - a, c - a) == 0) return;
    CircleF O = circumcircle(a, b, c);
    for (auto &p : {a, b, c}) assert(near(distf(O.c, to_f(p)), O.r, 1e-9));
    CircleF I = incircle(a, b, c);
    for (auto [p, q] : {pair{a, b}, pair{b, c}, pair{c, a}}) assert(near(line_dist(to_f(p), to_f(q), I.c), I.r, 1e-9));
    ld s1 = crossf(to_f(b - a), I.c - to_f(a)), s2 = crossf(to_f(c - b), I.c - to_f(b)), s3 = crossf(to_f(a - c), I.c - to_f(c));
    assert((s1 > 0 && s2 > 0 && s3 > 0) || (s1 < 0 && s2 < 0 && s3 < 0));  // the center is inside
}

// ---- 6. lens area ----
ld acos_lens(const Circle &A, const Circle &B) {
    ld d = sqrtl((ld)norm2(B.c - A.c)), a = A.r, b = B.r;
    if (d >= a + b) return 0;
    if (d <= fabsl(a - b)) return acosl(-1.0L) * min(a, b) * min(a, b);
    ld x = (d * d + a * a - b * b) / (2 * d * a), y = (d * d + b * b - a * a) / (2 * d * b);
    return a * a * acosl(x) + b * b * acosl(y) - sqrtl((-d + a + b) * (d + a - b) * (d - a + b) * (d + a + b)) / 2;
}

// ---- 7. circle and polygon: numerical integration ----
// Length of {y : (x, y) in poly and |y| <= sqrt(r^2 - x^2)} for x not at a vertex.
ld slice(const vector<PointF> &P, ld r, ld x) {
    ld s = sqrtl(max((ld)0, r * r - x * x));
    vector<ld> ys;
    int n = P.size();
    for (int i = 0; i < n; ++i) {
        PointF a = P[i], b = P[(i + 1) % n];
        if ((a.x < x) != (b.x < x)) ys.push_back(a.y + (b.y - a.y) * (x - a.x) / (b.x - a.x));
    }
    sort(ys.begin(), ys.end());
    ld len = 0;
    for (size_t i = 0; i + 1 < ys.size(); i += 2) len += max((ld)0, min(ys[i + 1], s) - max(ys[i], -s));
    return len;
}

ld brute_disc_polygon(const vector<Point> &poly, ll r) {
    vector<PointF> P;
    for (auto &p : poly) P.push_back(to_f(p));
    vector<ld> xs = {-(ld)r, (ld)r};
    int n = P.size();
    for (int i = 0; i < n; ++i) {
        xs.push_back(P[i].x);
        PointF a = P[i], d = P[(i + 1) % n] - P[i];          // edge points on the circle
        ld A = dotf(d, d), B = dotf(a, d), C = dotf(a, a) - (ld)r * r, D = B * B - A * C;
        if (D >= 0)
            for (ld t : {(-B - sqrtl(D)) / A, (-B + sqrtl(D)) / A})
                if (t >= 0 && t <= 1) xs.push_back(a.x + t * d.x);
    }
    vector<ld> th;
    for (ld x : xs)
        if (x >= -r && x <= r) th.push_back(asinl(max((ld)-1, min((ld)1, x / r))));
    sort(th.begin(), th.end());
    ld total = 0;
    for (size_t i = 0; i + 1 < th.size(); ++i) {
        ld lo = th[i], hi = th[i + 1];
        if (hi - lo < 1e-15) continue;
        int M = 2 * max(8, (int)ceill((hi - lo) / 0.004L));  // Simpson intervals of width at most 0.002
        ld h = (hi - lo) / M, acc = 0;
        for (int j = 0; j <= M; ++j) {
            ld t = lo + j * h, w = (j == 0 || j == M) ? 1 : (j % 2 ? 4 : 2);
            ld tt = min(hi - 1e-13L * (hi - lo), max(lo + 1e-13L * (hi - lo), t));  // stay off the breakpoints
            acc += w * slice(P, r, r * sinl(tt)) * r * cosl(tt);
        }
        total += acc * h / 3;
    }
    return total;
}

bool simple_polygon(const vector<Point> &p) {
    int n = p.size();
    auto sgn = [](i128 v) { return (v > 0) - (v < 0); };
    auto onseg = [&](Point a, Point b, Point q) {
        return cross(b - a, q - a) == 0 && min(a.x, b.x) <= q.x && q.x <= max(a.x, b.x) && min(a.y, b.y) <= q.y && q.y <= max(a.y, b.y);
    };
    auto inter = [&](Point a, Point b, Point c, Point d) {
        int d1 = sgn(cross(b - a, c - a)), d2 = sgn(cross(b - a, d - a)), d3 = sgn(cross(d - c, a - c)), d4 = sgn(cross(d - c, b - c));
        if (d1 * d2 < 0 && d3 * d4 < 0) return true;
        return onseg(a, b, c) || onseg(a, b, d) || onseg(c, d, a) || onseg(c, d, b);
    };
    for (int i = 0; i < n; ++i)
        for (int j = i + 1; j < n; ++j) {
            if (p[i].x == p[j].x && p[i].y == p[j].y) return false;
            if (j == i + 1 || (i == 0 && j == n - 1)) continue;
            if (inter(p[i], p[(i + 1) % n], p[j], p[(j + 1) % n])) return false;
        }
    for (int i = 0; i < n; ++i)                            // no edge folds back on the next one
        if (cross(p[(i + 1) % n] - p[i], p[(i + 2) % n] - p[(i + 1) % n]) == 0 &&
            dot(p[(i + 1) % n] - p[i], p[(i + 2) % n] - p[(i + 1) % n]) < 0) return false;
    return true;
}

vector<Point> random_polygon(int n, ll R) {
    for (;;) {
        vector<pair<ld, Point>> v;
        for (int i = 0; i < n; ++i) {
            ld ang = 2 * acosl(-1.0L) * (i + 0.1L + 0.8L * (trng() % 1000) / 1000.0L) / n, rad = R * (0.2L + 0.8L * (trng() % 1000) / 1000.0L);
            v.push_back({ang, Point{llroundl(rad * cosl(ang)) + rnd(-2, 2), llroundl(rad * sinl(ang)) + rnd(-2, 2)}});
        }
        vector<Point> p;
        for (auto &e : v) p.push_back(e.second);
        if (trng() % 2) reverse(p.begin(), p.end());       // either orientation
        if (simple_polygon(p)) return p;
    }
}

void test_polygon(int n, ll R) {
    vector<Point> poly = random_polygon(n, R);
    Circle C{{rnd(-R / 2, R / 2), rnd(-R / 2, R / 2)}, rnd(1, R)};
    vector<Point> shifted;
    for (auto &p : poly) shifted.push_back(p - C.c);
    ld got = circle_polygon_area(C, poly), want = brute_disc_polygon(shifted, C.r);
    if (!near(got, want, 1e-7)) {
        fprintf(stderr, "polygon area mismatch: got %.12Lf want %.12Lf\n", got, want);
        assert(false);
    }
}

int main() {
    // AOJ samples
    assert(tangent_count({{1, 1}, 1}, {{6, 2}, 2}) == 4 && tangent_count({{1, 2}, 1}, {{4, 2}, 2}) == 3);
    assert(tangent_count({{1, 2}, 1}, {{3, 2}, 2}) == 2 && tangent_count({{0, 0}, 1}, {{1, 0}, 2}) == 1);
    assert(tangent_count({{0, 0}, 1}, {{0, 0}, 2}) == 0);
    {
        auto p = circle_circle({{0, 0}, 2}, {{2, 0}, 2});
        assert(p.size() == 2 && near(p[0].x, 1, 1e-15) && near(p[0].y, sqrtl(3), 1e-15) && near(p[1].y, -sqrtl(3), 1e-15));
        auto q = circle_circle({{0, 0}, 2}, {{0, 3}, 1});
        assert(q.size() == 1 && near(q[0].x, 0, 1e-15) && near(q[0].y, 2, 1e-15));
        auto l = circle_line({{2, 1}, 1}, {0, 1}, {4, 1});
        assert(l.size() == 2 && near(l[0].x, 1, 1e-15) && near(l[1].x, 3, 1e-15));
        assert(circle_line({{2, 1}, 1}, {3, 0}, {3, 3}).size() == 1);
        auto t = tangents_from_point({{2, 2}, 2}, {-3, 0});
        sort(t.begin(), t.end(), [](PointF a, PointF b) { return a.x < b.x; });
        assert(near(t[0].x, 0.6206896552L, 1e-9) && near(t[0].y, 3.4482758621L, 1e-9) && near(t[1].x, 2, 1e-12) && near(t[1].y, 0, 1e-12));
        auto g = common_tangents({{1, 1}, 1}, {{6, 2}, 2});
        vector<PointF> ga;
        for (auto &e : g) ga.push_back(e.first);
        sort(ga.begin(), ga.end(), [](PointF a, PointF b) { return a.x < b.x; });
        ld want[4][2] = {{0.6153846154L, 1.9230769231L}, {1.0L, 0.0L}, {1.4183420913L, 1.9082895434L}, {1.7355040625L, 0.3224796874L}};
        for (int i = 0; i < 4; ++i) assert(near(ga[i].x, want[i][0], 1e-9) && near(ga[i].y, want[i][1], 1e-9));
        auto g4 = common_tangents({{0, 0}, 1}, {{1, 0}, 2});
        assert(g4.size() == 1 && near(g4[0].first.x, -1, 1e-15) && near(g4[0].first.y, 0, 1e-15));
        CircleF I = incircle({1, -2}, {3, 2}, {-2, 0});
        assert(near(I.c.x, 0.53907943898209422325L, 1e-12) && near(I.c.y, -0.26437392711448356856L, 1e-12) && near(I.r, 1.18845545916395465278L, 1e-12));
        CircleF O = circumcircle({1, -2}, {3, 2}, {-2, 0});
        assert(near(O.c.x, 0.625L, 1e-15) && near(O.c.y, 0.6875L, 1e-15) && near(O.r, 2.71353666826155124291L, 1e-12));
        assert(near(circle_circle_area({{0, 0}, 1}, {{2, 0}, 2}), 1.40306643968573875104L, 1e-12));
        assert(near(circle_circle_area({{1, 0}, 1}, {{0, 0}, 3}), acosl(-1.0L), 1e-15));
        assert(near(circle_polygon_area({{0, 0}, 5}, {{1, 1}, {4, 1}, {5, 5}}), 4.639858417607L, 1e-11));
        assert(near(circle_polygon_area({{0, 0}, 5}, {{0, 0}, {-3, -6}, {1, -3}, {5, -4}}), 11.787686807576L, 1e-11));
        // polygon inside the disc, disc inside the polygon, edge tangent to the circle, vertex on the circle
        assert(near(circle_polygon_area({{0, 0}, 100}, {{1, 1}, {4, 1}, {5, 5}}), 6.0L, 1e-15));
        assert(near(circle_polygon_area({{2, 3}, 4}, {{-50, -50}, {50, -50}, {50, 50}, {-50, 50}}), 16 * acosl(-1.0L), 1e-15));
        assert(near(circle_polygon_area({{0, 0}, 5}, {{-9, 5}, {9, 5}, {0, 0}}), brute_disc_polygon({{-9, 5}, {9, 5}, {0, 0}}, 5), 1e-9));
        assert(near(circle_polygon_area({{0, 0}, 5}, {{3, 4}, {-3, 4}, {0, -9}}), brute_disc_polygon({{3, 4}, {-3, 4}, {0, -9}}, 5), 1e-9));
    }
    test_exact_large();
    test_radius_zero();
    for (int it = 0; it < 200000; ++it) {
        ll R = it % 3 == 0 ? 6 : it % 3 == 1 ? 30 : 1000000000;
        test_line(R);
        test_pair(R);
        test_point(R);
        test_triangle(R == 1000000000 ? 10000 : R);
    }
    for (int it = 0; it < 20000; ++it) {                 // exhaustive-ish small pairs: many tangencies
        Circle A{{rnd(-4, 4), rnd(-4, 4)}, rnd(1, 5)}, B{{rnd(-4, 4), rnd(-4, 4)}, rnd(1, 5)};
        check_pair(A, B, 1e-12);
        ld got = circle_circle_area(A, B), want = acos_lens(A, B);
        assert(near(got, want, 1e-12));
    }
    for (int it = 0; it < 20000; ++it) {
        ll R = it % 2 ? 100 : 10000;
        Circle A{{rnd(-R, R), rnd(-R, R)}, rnd(1, R)}, B{{rnd(-R, R), rnd(-R, R)}, rnd(1, R)};
        ld m = (ld)min(A.r, B.r);                          // the acos formula itself loses digits on thin lenses,
        assert(fabsl(circle_circle_area(A, B) - acos_lens(A, B)) <= 1e-9 * m * m);  // so compare on the disc's scale
    }
    for (int it = 0; it < 300; ++it) test_polygon(3 + it % 10, it % 2 ? 12 : 100);
    puts("circles: all tests passed");
    return 0;
}
