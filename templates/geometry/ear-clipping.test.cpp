// Stress test for templates/geometry/ear-clipping.cpp.
//
// A triangulation is not unique, so there is no reference answer: the test checks that the output IS a triangulation.
//   * exactly n - 2 triangles, each with three distinct vertex indices, counter-clockwise, of positive area;
//   * area: the doubled areas of the triangles sum to the polygon's doubled area (exact integers);
//   * non-overlap: every two triangles have disjoint interiors (separating-axis test on their edges);
//   * inside: every triangle's centroid is strictly inside the polygon, no polygon vertex is strictly inside a triangle,
//     and no triangle side properly crosses a polygon edge.
// Area sum + disjoint interiors + "inside" means the triangles tile the polygon.
// Inputs: fixed cases (triangle, square, arrowhead, comb, spiral, collinear runs on every side, both orientations) and
// 6000 random simple polygons of 3..14 vertices on small grids (collinear vertices everywhere): star-shaped ones and general
// ones obtained by untangling a random closed path with 2-opt moves; each is also tested reversed. Then three 2000-vertex
// polygons for the O(n^2) running time.

#define main template_demo_main
#include "ear-clipping.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <cstdio>
#include <random>

namespace {

mt19937_64 rng(4242);
ll rnd(ll lo, ll hi) { return lo + (ll)(rng() % (unsigned long long)(hi - lo + 1)); }

bool on_segment(const Pt &a, const Pt &b, const Pt &p) {
    return orient(a, b, p) == 0 && min(a.x, b.x) <= p.x && p.x <= max(a.x, b.x) && min(a.y, b.y) <= p.y && p.y <= max(a.y, b.y);
}
bool segments_touch(const Pt &a, const Pt &b, const Pt &c, const Pt &d) {
    int d1 = orient(a, b, c), d2 = orient(a, b, d), d3 = orient(c, d, a), d4 = orient(c, d, b);
    if (d1 * d2 < 0 && d3 * d4 < 0) return true;
    return on_segment(a, b, c) || on_segment(a, b, d) || on_segment(c, d, a) || on_segment(c, d, b);
}
bool proper_cross(const Pt &a, const Pt &b, const Pt &c, const Pt &d) {
    return orient(a, b, c) * orient(a, b, d) < 0 && orient(c, d, a) * orient(c, d, b) < 0;
}
bool same(const Pt &a, const Pt &b) { return a.x == b.x && a.y == b.y; }

bool is_simple(const vector<Pt> &p) {
    int n = (int)p.size();
    if (n < 3) return false;
    for (int i = 0; i < n; ++i)
        for (int j = i + 1; j < n; ++j)
            if (same(p[i], p[j])) return false;
    for (int i = 0; i < n; ++i)
        for (int j = i + 1; j < n; ++j) {
            Pt a = p[i], b = p[(i + 1) % n], c = p[j], d = p[(j + 1) % n];
            if (j == i + 1) {   // consecutive: only the shared vertex b == c
                if (orient(a, b, d) == 0 && (on_segment(a, b, d) || on_segment(c, d, a))) return false;
            } else if (i == 0 && j == n - 1) {
                if (orient(c, d, b) == 0 && (on_segment(c, d, b) || on_segment(a, b, c))) return false;
            } else if (segments_touch(a, b, c, d))
                return false;
        }
    return true;
}

__int128 area2(const vector<Pt> &p) {
    __int128 s = 0;
    for (size_t i = 0; i < p.size(); ++i) {
        const Pt &a = p[i], &b = p[(i + 1) % p.size()];
        s += (__int128)a.x * b.y - (__int128)a.y * b.x;
    }
    return s;
}

// 1 strictly inside, 0 on the boundary, -1 outside (exact crossing number).
int point_in_polygon(const vector<Pt> &p, const Pt &q) {
    int n = (int)p.size();
    bool in = false;
    for (int i = 0; i < n; ++i) {
        const Pt &a = p[i], &b = p[(i + 1) % n];
        if (on_segment(a, b, q)) return 0;
        if ((a.y > q.y) != (b.y > q.y)) {
            int o = orient(a, b, q);
            if ((b.y > a.y) == (o > 0)) in = !in;
        }
    }
    return in ? 1 : -1;
}

bool interiors_disjoint(const array<Pt, 3> &s, const array<Pt, 3> &t) {
    for (int side = 0; side < 2; ++side) {
        const array<Pt, 3> &A = side ? t : s, &B = side ? s : t;
        for (int i = 0; i < 3; ++i) {
            bool sep = true;
            for (int j = 0; j < 3; ++j)
                if (orient(A[i], A[(i + 1) % 3], B[j]) > 0) sep = false;
            if (sep) return true;
        }
    }
    return false;
}

int checked = 0;

void check(const vector<Pt> &poly, bool full = true) {
    assert(is_simple(poly) || !full);
    int n = (int)poly.size();
    vector<array<int, 3>> t = ear_clipping(poly);
    assert((int)t.size() == n - 2);
    __int128 sum = 0;
    vector<array<Pt, 3>> T;
    for (auto &x : t) {
        for (int v : x) assert(0 <= v && v < n);
        assert(x[0] != x[1] && x[1] != x[2] && x[0] != x[2]);
        const Pt &a = poly[x[0]], &b = poly[x[1]], &c = poly[x[2]];
        assert(orient(a, b, c) > 0);
        sum += (__int128)(b.x - a.x) * (c.y - a.y) - (__int128)(b.y - a.y) * (c.x - a.x);
        T.push_back({a, b, c});
    }
    __int128 A = area2(poly);
    assert(sum == (A < 0 ? -A : A));
    if (!full) {
        ++checked;
        return;
    }
    vector<Pt> scaled(n);   // the polygon times 3, so that centroids are lattice points
    for (int i = 0; i < n; ++i) scaled[i] = {3 * poly[i].x, 3 * poly[i].y};
    for (size_t i = 0; i < T.size(); ++i) {
        const auto &tr = T[i];
        Pt g{tr[0].x + tr[1].x + tr[2].x, tr[0].y + tr[1].y + tr[2].y};
        assert(point_in_polygon(scaled, g) == 1);
        for (const Pt &q : poly) {
            bool strictly = orient(tr[0], tr[1], q) > 0 && orient(tr[1], tr[2], q) > 0 && orient(tr[2], tr[0], q) > 0;
            assert(!strictly);
        }
        for (int k = 0; k < 3; ++k)
            for (int e = 0; e < n; ++e) assert(!proper_cross(tr[k], tr[(k + 1) % 3], poly[e], poly[(e + 1) % n]));
        for (size_t j = i + 1; j < T.size(); ++j) assert(interiors_disjoint(T[i], T[j]));
    }
    ++checked;
    vector<Pt> rev(poly.rbegin(), poly.rend());   // the same polygon clockwise
    vector<array<int, 3>> r = ear_clipping(rev);
    assert((int)r.size() == n - 2);
    __int128 rsum = 0;
    for (auto &x : r) {
        const Pt &a = rev[x[0]], &b = rev[x[1]], &c = rev[x[2]];
        assert(orient(a, b, c) > 0);
        rsum += (__int128)(b.x - a.x) * (c.y - a.y) - (__int128)(b.y - a.y) * (c.x - a.x);
    }
    assert(rsum == sum);
}

// Star-shaped around the origin: distinct directions sorted by angle, random radius along each.
vector<Pt> star(int n, int R) {
    vector<Pt> dirs;
    for (int tries = 0; (int)dirs.size() < n && tries < 1000; ++tries) {
        Pt d{rnd(-R, R), rnd(-R, R)};
        if (d.x == 0 && d.y == 0) continue;
        bool dup = false;
        for (const Pt &e : dirs)
            if (orient({0, 0}, e, d) == 0 && e.x * d.x + e.y * d.y > 0) dup = true;
        if (!dup) dirs.push_back(d);
    }
    auto half = [](const Pt &p) { return p.y < 0 || (p.y == 0 && p.x < 0); };
    sort(dirs.begin(), dirs.end(), [&](const Pt &a, const Pt &b) {
        if (half(a) != half(b)) return half(a) < half(b);
        return orient({0, 0}, a, b) > 0;
    });
    return dirs;   // the points themselves; the origin need not be inside, the caller checks simplicity
}

// A random closed path untangled by 2-opt: reversing a stretch between two crossing edges shortens the path, so it ends.
vector<Pt> untangle(int n, int R) {
    vector<Pt> p;
    while ((int)p.size() < n) {
        Pt q{rnd(0, R), rnd(0, R)};
        bool dup = false;
        for (const Pt &r : p) dup |= same(r, q);
        if (!dup) p.push_back(q);
    }
    for (int it = 0; it < 2000; ++it) {
        bool changed = false;
        for (int i = 0; i < n && !changed; ++i)
            for (int j = i + 2; j < n && !changed; ++j) {
                if (i == 0 && j == n - 1) continue;
                if (segments_touch(p[i], p[i + 1], p[j], p[(j + 1) % n])) {
                    reverse(p.begin() + i + 1, p.begin() + j + 1);
                    changed = true;
                }
            }
        if (!changed) break;
    }
    return p;
}

}  // namespace

int main() {
    check({{0, 0}, {1, 0}, {0, 1}});
    check({{0, 0}, {2, 0}, {2, 2}, {0, 2}});
    check({{0, 0}, {2, 0}, {4, 0}, {2, 2}, {4, 4}, {0, 4}});                          // arrowhead + a 180-degree vertex
    check({{0, 0}, {1, 0}, {2, 0}, {3, 0}, {3, 1}, {3, 2}, {3, 3}, {2, 3}, {1, 3}, {0, 3}, {0, 2}, {0, 1}});   // collinear sides
    check({{0, 0}, {6, 0}, {6, 1}, {5, 1}, {5, 5}, {4, 5}, {4, 1}, {3, 1}, {3, 5}, {2, 5}, {2, 1}, {1, 1}, {1, 5}, {0, 5}});  // comb
    check({{0, 0}, {5, 0}, {5, 5}, {1, 5}, {1, 2}, {3, 2}, {3, 3}, {2, 3}, {2, 4}, {4, 4}, {4, 1}, {0, 1}});   // spiral
    check({{0, 0}, {4, 0}, {4, 4}, {2, 4}, {2, 2}, {1, 2}, {1, 4}, {0, 4}});
    check({{0, 0}, {2, 1}, {4, 2}, {6, 3}, {0, 3}});                                    // triangle with points on the slope
    check({{1, 0}, {2, 0}, {2, 2}, {0, 2}, {0, 0}});                                    // the search starts at a 180-degree vertex
    int stars = 0, general = 0;
    for (int it = 0; it < 3000; ++it) {
        vector<Pt> p = star((int)rnd(3, 14), (int)rnd(2, 5));
        if (p.size() >= 3 && is_simple(p) && area2(p) != 0) check(p), ++stars;
    }
    for (int it = 0; it < 3000; ++it) {
        vector<Pt> p = untangle((int)rnd(3, 12), (int)rnd(3, 6));
        if (is_simple(p) && area2(p) != 0) check(p), ++general;
    }
    assert(stars > 1500 && general > 1500);
    // Running time: three 2000-vertex polygons (a star, a comb, a near-circle), area and count only.
    for (int shape = 0; shape < 3; ++shape) {
        vector<Pt> p;
        if (shape == 0) {
            p = star(2000, 100000);
        } else if (shape == 1) {   // a comb with 500 teeth of height 1000: 2000 vertices, half of them reflex
            int T = 500;
            p.push_back({0, 0});
            p.push_back({2 * T - 1, 0});
            for (int k = T - 1; k >= 0; --k) {
                p.push_back({2 * k + 1, 1000});
                p.push_back({2 * k, 1000});
                if (k > 0) p.push_back({2 * k, 1}), p.push_back({2 * k - 1, 1});
            }
        } else {
            for (int i = 0; i < 2000; ++i) {
                double a = 2 * 3.14159265358979 * i / 2000;
                p.push_back({(ll)(1e8 * cos(a)), (ll)(1e8 * sin(a))});
            }
        }
        assert(is_simple(p));
        check(p, false);
    }
    printf("ear-clipping: %d polygons checked (%d star-shaped, %d general)\n", checked, stars, general);
    return 0;
}
