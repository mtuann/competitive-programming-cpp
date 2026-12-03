// Stress test for templates/geometry/half-plane-intersection.cpp.
//
// Brute force: every pair of boundary lines gives a candidate vertex; keep the candidates that satisfy
// every half-plane, hull them, and take the area. That is a completely different route (no angle sort,
// no deque), so a wrong tie-break or a wrong pop shows up as a different area.
//
// Checks:
//   * the fixed cases below (square, strip, empty strip, kernel of a non-convex polygon, duplicates,
//     parallel copies, near-parallel lines, one half-plane, no half-plane);
//   * 40000 random sets of 1..10 half-planes with integer endpoints in [-6, 6] inside the box [-20, 20]^2:
//     the area matches the brute force, every returned vertex satisfies every half-plane, and the
//     polygon is counter-clockwise and convex.

#define main template_demo_main
#include "half-plane-intersection.cpp"
#undef main

#include <cassert>
#include <cstdio>
#include <random>

namespace {

const ld BOX = 20.0L;

// ---- brute force ---------------------------------------------------------------------------------

vector<HalfPlane> with_box(vector<HalfPlane> hps, ld box) {
    hps.emplace_back(Point{-box, -box}, Point{box, -box});
    hps.emplace_back(Point{box, -box}, Point{box, box});
    hps.emplace_back(Point{box, box}, Point{-box, box});
    hps.emplace_back(Point{-box, box}, Point{-box, -box});
    return hps;
}

bool feasible(const vector<HalfPlane> &hps, const Point &q, ld tol) {
    for (const HalfPlane &h : hps)
        if (h.dist(q) < -tol) return false;
    return true;
}

vector<Point> convex_hull(vector<Point> pts) {
    sort(pts.begin(), pts.end(), [](const Point &a, const Point &b) {
        if (a.x != b.x) return a.x < b.x;
        return a.y < b.y;
    });
    pts.erase(unique(pts.begin(), pts.end(),
                     [](const Point &a, const Point &b) {
                         return fabsl(a.x - b.x) < 1e-11L && fabsl(a.y - b.y) < 1e-11L;
                     }),
              pts.end());
    if (pts.size() < 3) return pts;
    vector<Point> h(2 * pts.size());
    int k = 0;
    for (size_t i = 0; i < pts.size(); ++i) {
        while (k >= 2 && cross(h[k - 1] - h[k - 2], pts[i] - h[k - 2]) <= 0) --k;
        h[k++] = pts[i];
    }
    for (size_t i = pts.size() - 1, t = k + 1; i-- > 0;) {
        while (k >= static_cast<int>(t) && cross(h[k - 1] - h[k - 2], pts[i] - h[k - 2]) <= 0) --k;
        h[k++] = pts[i];
    }
    h.resize(k - 1);
    return h;
}

// Area of the intersection, found without any angle sorting.
ld brute_area(const vector<HalfPlane> &raw, ld box) {
    vector<HalfPlane> hps = with_box(raw, box);
    vector<Point> cand;
    for (size_t i = 0; i < hps.size(); ++i)
        for (size_t j = i + 1; j < hps.size(); ++j) {
            if (parallel(hps[i], hps[j])) continue;
            Point q = line_intersection(hps[i], hps[j]);
            if (fabsl(q.x) > 2 * box || fabsl(q.y) > 2 * box) continue;
            if (feasible(hps, q, 1e-9L)) cand.push_back(q);
        }
    return polygon_area(convex_hull(cand));
}

// ---- helpers -------------------------------------------------------------------------------------

HalfPlane hp(ld ax, ld ay, ld bx, ld by) { return HalfPlane(Point{ax, ay}, Point{bx, by}); }

void check(const vector<HalfPlane> &hps, const char *what) {
    vector<Point> poly = halfplane_intersection(hps, BOX);
    ld got = polygon_area(poly);
    ld want = brute_area(hps, BOX);
    if (fabsl(got - want) > 1e-4L) {
        printf("area mismatch (%s): got %.9f want %.9f, %d half-planes\n", what,
               static_cast<double>(got), static_cast<double>(want), static_cast<int>(hps.size()));
        for (const HalfPlane &h : hps)
            printf("  p=(%.0f,%.0f) pq=(%.0f,%.0f)\n", static_cast<double>(h.p.x),
                   static_cast<double>(h.p.y), static_cast<double>(h.pq.x), static_cast<double>(h.pq.y));
        assert(false);
    }
    assert(want <= 1e-3L || !poly.empty());                     // a region with area is never reported empty
    vector<HalfPlane> all = with_box(hps, BOX);
    int n = static_cast<int>(poly.size());
    for (int i = 0; i < n; ++i) {
        if (!feasible(all, poly[i], 1e-6L)) {
            printf("infeasible vertex (%s): (%.9f, %.9f)\n", what, static_cast<double>(poly[i].x),
                   static_cast<double>(poly[i].y));
            for (const HalfPlane &h : hps)
                printf("  p=(%.0f,%.0f) pq=(%.0f,%.0f) dist=%.12f\n", static_cast<double>(h.p.x),
                       static_cast<double>(h.p.y), static_cast<double>(h.pq.x),
                       static_cast<double>(h.pq.y), static_cast<double>(h.dist(poly[i])));
            assert(false);
        }
        Point a = poly[i], b = poly[(i + 1) % n], c = poly[(i + 2) % n];
        assert(cross(b - a, c - a) >= -1e-6L);                  // counter-clockwise and convex
    }
}

void fixed_cases() {
    // the unit square, each half-plane keeping its left side
    vector<HalfPlane> sq = {hp(0, 0, 1, 0), hp(1, 0, 1, 1), hp(1, 1, 0, 1), hp(0, 1, 0, 0)};
    vector<Point> poly = halfplane_intersection(sq, BOX);
    assert(poly.size() == 4);
    assert(fabsl(polygon_area(poly) - 1.0L) < 1e-9L);
    check(sq, "unit square");

    // duplicates and looser parallel copies must not change the answer
    vector<HalfPlane> dup = sq;
    dup.push_back(hp(0, 0, 2, 0));       // the same line, same direction
    dup.push_back(hp(0, -5, 1, -5));     // a looser copy of y >= 0
    dup.push_back(hp(3, 0, 3, 1));       // a looser copy of x <= 1
    check(dup, "duplicates and looser copies");
    assert(fabsl(polygon_area(halfplane_intersection(dup, BOX)) - 1.0L) < 1e-9L);

    // a strip: unbounded without the box, a rectangle with it
    vector<HalfPlane> strip = {hp(0, 0, 1, 0), hp(0, 1, -1, 1)};   // y >= 0 and y <= 1
    assert(fabsl(polygon_area(halfplane_intersection(strip, BOX)) - 2 * BOX) < 1e-9L);
    check(strip, "strip");

    // an empty strip: y >= 1 and y <= 0
    vector<HalfPlane> none = {hp(0, 1, 1, 1), hp(0, 0, -1, 0)};
    assert(halfplane_intersection(none, BOX).empty());
    check(none, "empty strip");

    // no half-plane at all, and a single one: the box and a half of it
    assert(fabsl(polygon_area(halfplane_intersection({}, BOX)) - 4 * BOX * BOX) < 1e-9L);
    vector<HalfPlane> one = {hp(0, 0, 1, 0)};
    assert(fabsl(polygon_area(halfplane_intersection(one, BOX)) - 2 * BOX * BOX) < 1e-9L);

    // the kernel of the Big Brother sample polygon (clockwise input, so every edge is reversed)
    ld vx[] = {0, 0, 1, 1, 2, 2, 3, 3}, vy[] = {0, 1, 1, 2, 2, 1, 1, 0};
    vector<HalfPlane> kernel;
    for (int i = 0; i < 8; ++i) {
        int j = (i + 1) % 8;
        kernel.push_back(hp(vx[j], vy[j], vx[i], vy[i]));
    }
    assert(fabsl(polygon_area(halfplane_intersection(kernel, BOX)) - 1.0L) < 1e-9L);
    check(kernel, "polygon kernel");

    // a polygon with an empty kernel (the second Big Brother sample)
    ld wx[] = {0, 0, 1, 1, 2, 2, 3, 3}, wy[] = {0, 2, 2, 1, 1, 2, 2, 0};
    vector<HalfPlane> empty_kernel;
    for (int i = 0; i < 8; ++i) {
        int j = (i + 1) % 8;
        empty_kernel.push_back(hp(wx[j], wy[j], wx[i], wy[i]));
    }
    assert(polygon_area(halfplane_intersection(empty_kernel, BOX)) < 1e-9L);

    // near-parallel boundary lines: the intersection point is far away but the answer stays the box corner region
    vector<HalfPlane> near = {hp(0, 0, 1000000, 1), hp(0, 1, 1000000, 0)};
    check(near, "near-parallel");

    // a triangle, and the same triangle with a half-plane that cuts it in half
    vector<HalfPlane> tri = {hp(0, 0, 4, 0), hp(4, 0, 0, 4), hp(0, 4, 0, 0)};
    assert(fabsl(polygon_area(halfplane_intersection(tri, BOX)) - 8.0L) < 1e-9L);
    tri.push_back(hp(0, 1, 1, 1));   // y >= 1
    check(tri, "cut triangle");
}

}   // namespace

int main() {
    fixed_cases();

    mt19937_64 rng(12345);
    auto coord = [&]() { return static_cast<ld>(static_cast<long long>(rng() % 13) - 6); };
    for (int t = 0; t < 40000; ++t) {
        int n = static_cast<int>(rng() % 10) + 1;
        vector<HalfPlane> hps;
        while (static_cast<int>(hps.size()) < n) {
            ld ax = coord(), ay = coord(), bx = coord(), by = coord();
            if (ax == bx && ay == by) continue;
            hps.push_back(hp(ax, ay, bx, by));
        }
        check(hps, "random");
    }

    printf("half-plane-intersection: all tests passed\n");
    return 0;
}
