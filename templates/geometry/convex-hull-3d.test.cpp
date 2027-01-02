// Stress test for convex-hull-3d.cpp:
//  1. random small sets on tiny grids (many coplanar, collinear and equal points) against a brute force that finds every
//     supporting plane of three points, builds the facet polygon in that plane, and finds the corners with Caratheodory;
//  2. invariants on larger sets (spheres, grids, cubes, prisms): closed oriented surface, every point below every triangle,
//     V - E + F = 2 for the triangulation and F <= 2n - 4;
//  3. centroid against a second origin, known solids, locate() against the brute force;
//  4. coordinates +-10^12: exact signs at the bound of the header;
//  5. the lifting map: the lower hull of (x, y, x^2 + y^2) is a Delaunay triangulation.
#define main template_demo_main
#include "convex-hull-3d.cpp"
#undef main

#include <cassert>
#include <random>
#include <set>

mt19937_64 rng(20270101);
ll rnd(ll lo, ll hi) { return lo + (ll)(rng() % (unsigned long long)(hi - lo + 1)); }
bool same(const P3& a, const P3& b) { return a.x == b.x && a.y == b.y && a.z == b.z; }
int sgn(i128 v) { return v > 0 ? 1 : v < 0 ? -1 : 0; }
bool zero(const V3& w) { return w.x == 0 && w.y == 0 && w.z == 0; }
i128 dotv(const V3& a, const V3& b) { return a.x * b.x + a.y * b.y + a.z * b.z; }

struct Brute {
    int dim = 0, v = 0, e = 0, f = 0;
    i128 vol = 0;
    long double area = 0;
    vector<P3> pts;
    vector<array<int, 3>> planes;                          // one outward triple per facet
};

// Is q in the convex hull of s? Caratheodory: in a segment, a triangle or a tetrahedron of s.
bool in_hull(const vector<P3>& s, const P3& q) {
    int n = s.size();
    auto on_seg = [&](const P3& a, const P3& b) {
        return zero(cross(a, b, q)) && min(a.x, b.x) <= q.x && q.x <= max(a.x, b.x) && min(a.y, b.y) <= q.y && q.y <= max(a.y, b.y) &&
               min(a.z, b.z) <= q.z && q.z <= max(a.z, b.z);
    };
    for (int a = 0; a < n; ++a)
        for (int b = a; b < n; ++b)
            if (on_seg(s[a], s[b])) return true;
    for (int a = 0; a < n; ++a)
        for (int b = a + 1; b < n; ++b)
            for (int c = b + 1; c < n; ++c) {
                V3 w = cross(s[a], s[b], s[c]);
                if (zero(w)) continue;
                if (vol6(s[a], s[b], s[c], q) == 0 && dotv(w, cross(s[a], s[b], q)) >= 0 && dotv(w, cross(s[b], s[c], q)) >= 0 &&
                    dotv(w, cross(s[c], s[a], q)) >= 0)
                    return true;
                for (int d = c + 1; d < n; ++d) {
                    int o = sgn(vol6(s[a], s[b], s[c], s[d]));
                    if (o && sgn(vol6(s[a], s[b], s[c], q)) * o >= 0 && sgn(vol6(s[a], s[d], s[b], q)) * o >= 0 &&
                        sgn(vol6(s[b], s[d], s[c], q)) * o >= 0 && sgn(vol6(s[c], s[d], s[a], q)) * o >= 0)
                        return true;
                }
            }
    return false;
}

Brute brute(const vector<P3>& in) {
    Brute B;
    for (auto& q : in) {
        bool dup = false;
        for (auto& r : B.pts) dup |= same(q, r);
        if (!dup) B.pts.push_back(q);
    }
    auto& p = B.pts;
    int n = p.size();
    if (n >= 2) B.dim = 1;
    for (int a = 0; a < n; ++a)
        for (int b = a + 1; b < n; ++b)
            for (int c = b + 1; c < n; ++c) {
                if (zero(cross(p[a], p[b], p[c]))) continue;
                B.dim = max(B.dim, 2);
                for (int d = 0; d < n; ++d)
                    if (vol6(p[a], p[b], p[c], p[d]) != 0) B.dim = 3;
            }
    if (B.dim < 3) return B;
    vector<vector<int>> corners;
    vector<bool> ext(n);
    for (int a = 0; a < n; ++a) {
        vector<P3> rest;
        for (int b = 0; b < n; ++b)
            if (b != a) rest.push_back(p[b]);
        ext[a] = !in_hull(rest, p[a]);
        B.v += ext[a];
    }
    for (int a = 0; a < n; ++a)
        for (int b = a + 1; b < n; ++b)
            for (int c = b + 1; c < n; ++c) {
                if (zero(cross(p[a], p[b], p[c]))) continue;
                bool pos = false, neg = false, first = true;
                vector<int> on;
                for (int d = 0; d < n; ++d) {
                    i128 v = vol6(p[a], p[b], p[c], p[d]);
                    pos |= v > 0, neg |= v < 0;
                    if (v == 0) on.push_back(d);
                }
                if (pos && neg) continue;
                for (int x : on)                           // keep the first non-collinear triple of each plane only
                    for (int y : on)
                        for (int z : on)
                            if (x < y && y < z && !zero(cross(p[x], p[y], p[z])) && array<int, 3>{x, y, z} < array<int, 3>{a, b, c}) first = false;
                if (!first) continue;
                array<int, 3> t = {a, b, c};
                if (pos) swap(t[1], t[2]);
                V3 w = cross(p[t[0]], p[t[1]], p[t[2]]), s{0, 0, 0};
                for (int x : on)                           // directed polygon edges x -> y: everything on the left
                    for (int y : on) {
                        if (x == y) continue;
                        bool ok = true;
                        for (int z : on) {
                            i128 side = dotv(w, cross(p[x], p[y], p[z]));
                            ok &= side > 0 || (side == 0 && ((p[z].x - p[x].x) * (i128)(p[z].x - p[y].x) + (p[z].y - p[x].y) * (i128)(p[z].y - p[y].y) +
                                                             (p[z].z - p[x].z) * (i128)(p[z].z - p[y].z)) <= 0);
                        }
                        if (!ok) continue;
                        V3 u = cross(p[t[0]], p[x], p[y]);
                        s.x += u.x, s.y += u.y, s.z += u.z;
                    }
                B.area += sqrtl((long double)dotv(s, s)) / 2;
                B.vol += s.x * (p[t[0]].x - p[0].x) + s.y * (p[t[0]].y - p[0].y) + s.z * (p[t[0]].z - p[0].z);
                B.planes.push_back(t);
                vector<int> cs;
                for (int x : on)
                    if (ext[x]) cs.push_back(x);
                corners.push_back(cs);
            }
    B.f = corners.size();
    for (size_t i = 0; i < corners.size(); ++i)
        for (size_t j = i + 1; j < corners.size(); ++j) {
            vector<int> common;
            set_intersection(corners[i].begin(), corners[i].end(), corners[j].begin(), corners[j].end(), back_inserter(common));
            B.e += common.size() == 2;
        }
    return B;
}

void check_surface(const vector<P3>& p, const Hull3& H, bool all_points = true) {
    set<pair<int, int>> edges;
    set<int> used;
    for (auto& f : H.faces) {
        assert(!zero(cross(p[f[0]], p[f[1]], p[f[2]])));
        for (int k = 0; k < 3; ++k) assert(edges.insert({f[k], f[(k + 1) % 3]}).second), used.insert(f[k]);
        if (all_points)
            for (auto& q : p) assert(vol6(p[f[0]], p[f[1]], p[f[2]], q) <= 0);
    }
    for (auto& [u, v] : edges) assert(edges.count({v, u}));
    int V = used.size(), E = edges.size() / 2, F = H.faces.size();
    assert(V - E + F == 2 && F == 2 * V - 4 && F <= 2 * (int)p.size() - 4);
}

bool close(long double a, long double b) { return fabsl(a - b) <= 1e-9L * max({1.0L, fabsl(a), fabsl(b)}); }

int count_dim[4];
void check_small(const vector<P3>& p) {
    Hull3 H = convex_hull_3d(p);
    Brute B = brute(p);
    assert(H.dim == B.dim);
    ++count_dim[H.dim];
    if (H.dim < 3) {
        assert(H.faces.empty());
        return;
    }
    check_surface(p, H);
    assert(volume6(p, H) == B.vol);
    assert(close(surface_area(p, H), B.area));
    TrueFaces T = true_faces(p, H);
    assert(T.vertices == B.v && T.edges == B.e && T.facets == B.f);
    for (int it = 0; it < 5; ++it) {
        P3 q{rnd(-4, 4), rnd(-4, 4), rnd(-4, 4)};
        int want = in_hull(B.pts, q) ? 1 : -1;
        for (auto& t : B.planes)
            if (want == 1 && vol6(p.empty() ? q : B.pts[t[0]], B.pts[t[1]], B.pts[t[2]], q) == 0) want = 0;
        assert(locate(p, H, q) == want);
    }
    // centroid: tetrahedra from another origin give the same point
    auto g = centroid(p, H);
    long double s = 0, gx = 0;
    P3 o{17, -5, 9};
    for (auto& f : H.faces) {
        long double w = -vol6(p[f[0]], p[f[1]], p[f[2]], o);
        s += w, gx += w * ((long double)p[f[0]].x + p[f[1]].x + p[f[2]].x + o.x) / 4;
    }
    assert(close(g[0], gx / s));
}

int main() {
    // 1. small sets on tiny grids
    for (int it = 0; it < 12000; ++it) {
        int n = rnd(1, 9), r = rnd(1, 4);
        vector<P3> p(n);
        int shape = it % 4;
        for (auto& q : p) {
            q = {rnd(-r, r), rnd(-r, r), rnd(-r, r)};
            if (shape == 1) q = {rnd(0, 1) * r, rnd(0, 1) * r, rnd(0, 2)};  // corners and edge points of a box
            if (shape == 2 && it % 8 == 2) q.z = q.x + 2 * q.y;             // one plane
            if (shape == 3 && it % 16 == 3) q = {q.x, 2 * q.x, -q.x};       // one line
        }
        check_small(p);
    }
    for (int d = 0; d < 4; ++d) assert(count_dim[d] > 20);
    // 2. larger sets
    auto run = [&](const vector<P3>& p) {
        Hull3 H = convex_hull_3d(p);
        assert(H.dim == 3);
        check_surface(p, H);
        TrueFaces T = true_faces(p, H);
        assert(T.vertices >= 4 && T.facets >= 4 && T.facets <= 2 * T.vertices - 4);
        return make_pair(H, T);
    };
    for (int it = 0; it < 20; ++it) {
        vector<P3> p;
        for (int i = 0; i < 150; ++i) {
            long double a = rnd(0, 1000000) / 1e6L * 2 * acosl(-1.0L), z = rnd(-1000000, 1000000) / 1e6L, r = sqrtl(1 - z * z), R = it % 2 ? 30 : 1e9L;
            p.push_back({llroundl(R * r * cosl(a)), llroundl(R * r * sinl(a)), llroundl(R * z)});
        }
        run(p);
    }
    {
        vector<P3> p;                                      // full 5 x 5 x 5 grid: a cube
        for (int i = 0; i < 125; ++i) p.push_back({i % 5, i / 5 % 5, i / 25});
        for (int it = 0; it < 10; ++it) {
            shuffle(p.begin(), p.end(), rng);
            auto [H, T] = run(p);
            assert(T.vertices == 8 && T.edges == 12 && T.facets == 6);
            assert(volume6(p, H) == 6 * 64 && close(surface_area(p, H), 96));
            auto g = centroid(p, H);
            for (int k = 0; k < 3; ++k) assert(close(g[k], 2));
        }
    }
    {
        vector<P3> ring = {{5, 0, 0}, {4, 3, 0}, {3, 4, 0}, {0, 5, 0}, {-3, 4, 0}, {-4, 3, 0}, {-5, 0, 0}, {-4, -3, 0}, {-3, -4, 0}, {0, -5, 0}, {3, -4, 0}, {4, -3, 0}};
        vector<P3> p = ring;                               // a prism over a 12-gon
        for (auto q : ring) q.z = 7, p.push_back(q);
        auto [H, T] = run(p);
        assert(H.faces.size() == 44 && T.vertices == 24 && T.edges == 36 && T.facets == 14);
        p = ring, p.push_back({0, 0, 9});                  // a cone: one 12-gon and 12 triangles
        auto [H2, T2] = run(p);
        assert(T2.vertices == 13 && T2.edges == 24 && T2.facets == 13);
        assert(close(centroid(p, H2)[2], 9 / 4.0L));
    }
    // 4. the bound of the header
    const ll C = 1000000000000LL;
    {
        vector<P3> p;
        for (int m = 0; m < 8; ++m) p.push_back({m & 1 ? C : -C, m & 2 ? C : -C, m & 4 ? C : -C});
        p.push_back({C, C, C - 1}), p.push_back({0, 0, C}), p.push_back({C - 1, C - 1, C - 1});
        auto [H, T] = run(p);
        assert(T.vertices == 8 && T.facets == 6 && volume6(p, H) == (i128)48 * C * C * C);
        p[7] = {C - 1, C, C};                              // cut the corner (C, C, C) by one unit
        auto [H2, T2] = run(p);
        (void)H2;
        assert(T2.vertices == 9);
        p.pop_back(), p.pop_back(), p.pop_back();
        for (int it = 0; it < 300; ++it) {                 // random points next to the faces of the big cube
            for (int k = 0; k < 3; ++k) p.push_back({rnd(-C, C), rnd(0, 1) ? C - rnd(0, 1) : -C, rnd(-C, C)});
            if (p.size() > 60) p.resize(8);
            run(p);
        }
    }
    // 5. Delaunay by lifting: no point strictly inside the circle of a lower triangle
    for (int it = 0; it < 300; ++it) {
        int n = rnd(4, 30), r = it % 3 ? 20 : 3;
        vector<P3> p(n);
        for (auto& q : p) q.x = rnd(-r, r), q.y = rnd(-r, r), q.z = q.x * q.x + q.y * q.y;
        Hull3 H = convex_hull_3d(p);
        if (H.dim < 3) continue;
        ll area2 = 0;
        vector<P3> flat = p;
        for (auto& q : flat) q.z = 0;
        for (auto& f : H.faces) {
            V3 w = cross(p[f[0]], p[f[1]], p[f[2]]);
            if (w.z >= 0) continue;                        // lower triangles only
            P3 a = p[f[0]], b = p[f[2]], c = p[f[1]];      // counter-clockwise in the plane
            area2 += (ll)-w.z;
            for (auto& q : p) {
                ll ax = a.x - q.x, ay = a.y - q.y, bx = b.x - q.x, by = b.y - q.y, cx = c.x - q.x, cy = c.y - q.y;
                ll det = (ax * ax + ay * ay) * (bx * cy - by * cx) + (bx * bx + by * by) * (cx * ay - cy * ax) + (cx * cx + cy * cy) * (ax * by - ay * bx);
                assert(det <= 0);
            }
        }
        flat.push_back({0, 0, 1});                         // the triangles without the apex triangulate the 2D hull
        Hull3 F = convex_hull_3d(flat);
        ll want = 0;
        for (auto& f : F.faces)
            if (f[0] != n && f[1] != n && f[2] != n) want += llabs((ll)cross(flat[f[0]], flat[f[1]], flat[f[2]]).z);
        assert(area2 == want);
    }
    puts("convex-hull-3d: all tests passed");
    return 0;
}
