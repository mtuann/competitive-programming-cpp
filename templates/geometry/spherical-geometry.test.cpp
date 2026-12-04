// Stress test for spherical-geometry.cpp:
//  1. from_lat_lon gives unit vectors; poles and the equator land where they should;
//  2. central_angle against haversine_angle and against acos(u . v) on well-separated random pairs; on points 1e-12
//     rad apart (atan2 keeps the angle, acos in double returns 0) and on nearly antipodal points;
//  3. gc_normal is orthogonal to both points; gc_intersect gives two antipodal unit points on both planes;
//  4. on_arc against the arc parameter: p = cos t a + sin t w is on the minor arc iff 0 <= t <= L (margins kept);
//  5. cap_arc_intervals against dense sampling of the arc (caps of every radius, up to more than a hemisphere);
//  6. cap_circle_intersect: every point is unit and at angle rho from both centers; tangent and disjoint caps;
//  7. flight_paths on the two sample cases of ICPC WF 2012 J (4724.686, 6670.648, impossible; impossible twice).
#define main template_demo_main
#include "spherical-geometry.cpp"
#undef main

#include <cassert>
#include <random>

mt19937_64 trng(20261204);
ld urand(ld lo, ld hi) { return lo + (hi - lo) * (ld)(trng() >> 11) / (ld)(1ULL << 53); }
V3 rand_unit() {
    while (true) {
        V3 v{urand(-1, 1), urand(-1, 1), urand(-1, 1)};
        ld r = norm(v);
        if (r > 0.1L && r <= 1) return unit(v);
    }
}
bool near(ld a, ld b, ld tol) { return fabsl(a - b) <= tol; }

int main() {
    // 1. coordinates
    {
        V3 np = from_lat_lon(90, 123), eq = from_lat_lon(0, 90);
        assert(near(np.z, 1, 1e-13L) && near(eq.y, 1, 1e-13L) && near(eq.x, 0, 1e-13L));
        for (int it = 0; it < 1000; ++it) assert(near(norm(from_lat_lon(urand(-90, 90), urand(-360, 360))), 1, 1e-13L));
    }
    // 2. distances
    for (int it = 0; it < 20000; ++it) {
        ld la1 = urand(-90, 90), lo1 = urand(0, 360), la2 = urand(-90, 90), lo2 = urand(0, 360);
        V3 u = from_lat_lon(la1, lo1), v = from_lat_lon(la2, lo2);
        ld a = central_angle(u, v), h = haversine_angle(la1, lo1, la2, lo2);
        assert(a >= 0 && a <= PI);
        if (a > 1e-3L && a < PI - 1e-3L) assert(near(a, h, 1e-12L) && near(a, acosl(dot(u, v)), 1e-12L));
    }
    {
        // two points 1e-12 rad apart on the equator: atan2 keeps the angle, acos in double says 0
        V3 u = from_lat_lon(0, 0), v{cosl(1e-12L), sinl(1e-12L), 0};
        assert(near(central_angle(u, v), 1e-12L, 1e-24L));
        double d = (double)u.x * (double)v.x + (double)u.y * (double)v.y;
        assert(acos(d) == 0.0);
        // nearly antipodal: the angle is pi - 1e-12
        V3 w{-cosl(1e-12L), sinl(1e-12L), 0};
        assert(near(PI - central_angle(u, w), 1e-12L, 1e-13L));  // error about one ulp of pi
    }
    // 3. great circles
    for (int it = 0; it < 20000; ++it) {
        V3 a = rand_unit(), b = rand_unit(), c = rand_unit(), d = rand_unit();
        if (central_angle(a, b) < 1e-3L || central_angle(a, b) > PI - 1e-3L) continue;
        if (central_angle(c, d) < 1e-3L || central_angle(c, d) > PI - 1e-3L) continue;
        V3 n1 = gc_normal(a, b), n2 = gc_normal(c, d);
        assert(near(dot(n1, a), 0, 1e-13L) && near(dot(n1, b), 0, 1e-13L) && near(norm(n1), 1, 1e-13L));
        V3 p, q;
        if (norm(cross(n1, n2)) < 1e-3L) continue;
        assert(gc_intersect(n1, n2, p, q) == 2);
        for (V3 x : {p, q}) assert(near(norm(x), 1, 1e-13L) && near(dot(x, n1), 0, 1e-12L) && near(dot(x, n2), 0, 1e-12L));
        assert(near(norm(p + q), 0, 1e-13L));
    }
    {
        V3 a = from_lat_lon(0, 0), b = from_lat_lon(0, 50), p, q;  // the equator with itself
        assert(gc_intersect(gc_normal(a, b), gc_normal(b, a), p, q) == 0);
    }
    // 4. on_arc
    for (int it = 0; it < 20000; ++it) {
        V3 a = rand_unit(), b = rand_unit();
        ld L = central_angle(a, b);
        if (L < 1e-3L || L > PI - 1e-3L) continue;
        V3 w = unit(b - a * dot(a, b));
        ld t = urand(-PI, PI);
        if (fabsl(t) < 1e-6L || fabsl(t - L) < 1e-6L) continue;
        V3 p = a * cosl(t) + w * sinl(t);
        assert(on_arc(p, a, b) == (t > 0 && t < L));
        V3 off = unit(p + gc_normal(a, b) * 1e-6L);  // just off the great circle
        assert(!on_arc(off, a, b));
    }
    assert(on_arc(from_lat_lon(0, 0), from_lat_lon(0, 0), from_lat_lon(0, 10)));  // end points count
    // 5. caps against sampling
    for (int it = 0; it < 3000; ++it) {
        V3 a = rand_unit(), b = rand_unit(), c = rand_unit();
        ld L = central_angle(a, b);
        if (L < 1e-2L || L > PI - 1e-2L) continue;
        ld rho = urand(0.01L, 3.1L), k = cosl(rho);
        V3 w = unit(b - a * dot(a, b));
        auto iv = cap_arc_intervals(a, b, c, rho);
        for (auto [lo, hi] : iv) assert(0 <= lo && lo <= hi && hi <= L + 1e-13L);
        if (rho < PI / 2) assert(iv.size() <= 1);
        for (int s = 0; s <= 400; ++s) {
            ld t = L * s / 400;
            ld f = dot(a * cosl(t) + w * sinl(t), c) - k;
            if (fabsl(f) < 1e-9L) continue;
            bool in = false;
            for (auto [lo, hi] : iv) in |= lo - 1e-12L <= t && t <= hi + 1e-12L;
            assert(in == (f > 0));
        }
    }
    // 6. two cap boundaries
    for (int it = 0; it < 20000; ++it) {
        V3 ci = rand_unit(), cj = rand_unit(), out[2];
        ld rho = urand(0.01L, 1.5L);
        int k = cap_circle_intersect(ci, cj, rho, out);
        ld d = central_angle(ci, cj);
        if (fabsl(d - 2 * rho) < 1e-6L) continue;
        assert(k == (d < 2 * rho ? 2 : 0));
        for (int t = 0; t < k; ++t)
            assert(near(norm(out[t]), 1, 1e-13L) && near(central_angle(out[t], ci), rho, 1e-9L) &&
                   near(central_angle(out[t], cj), rho, 1e-9L));
    }
    {
        V3 ci = from_lat_lon(0, 0), cj = from_lat_lon(0, 20), out[2];  // tangent caps of radius 10 degrees
        assert(cap_circle_intersect(ci, cj, 10 * PI / 180, out) == 1);
        assert(near(central_angle(out[0], from_lat_lon(0, 10)), 0, 1e-9L));
    }
    // 7. ICPC WF 2012 J samples
    {
        auto r = flight_paths({{0, 0}, {0, 30}, {30, 0}}, 2000, {{{1, 2, 5000}}, {{1, 2, 4000}}, {{1, 2, 3000}}});
        assert(near(r[0], 4724.686L, 5e-4L) && near(r[1], 6670.648L, 5e-4L) && r[2] < 0);
        // the direct great-circle route from airport 2 to airport 3 is shorter but leaves the safety circles
        ld direct = central_angle(from_lat_lon(30, 0), from_lat_lon(0, 30)) * 6370;
        assert(direct < r[0] && near(direct, 4603.817L, 1e-3L));
        auto r2 = flight_paths({{45, 45}, {225, -45}}, 10000, {{{0, 1, 50000}}, {{1, 0, 50000}}});
        assert(r2[0] < 0 && r2[1] < 0);
    }
    puts("spherical-geometry: all tests passed");
    return 0;
}
