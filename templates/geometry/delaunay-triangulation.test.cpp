// Stress test for templates/geometry/delaunay-triangulation.cpp.
//
// Brute force (O(n^4)): a triple of points is a Delaunay triangle exactly when no other point lies strictly inside its
// circumcircle. The in-circle sign of the brute force is computed independently (the full 4x4 determinant on
// untranslated coordinates in __int128, safe for |x|, |y| <= 1e6), so a wrong sign convention or an overflow in the
// template's predicate shows up as a mismatch.
//
// Checks on every input:
//   * rep maps each point to the first copy of it; only representatives appear in the output;
//   * every triangle is counter-clockwise with positive area and its circumcircle is empty (brute in-circle);
//   * the triangles cover the convex hull exactly: their doubled areas sum to the hull's doubled area, they have pairwise
//     disjoint interiors (separating-axis test), and there are 2m - 2 - h of them (m distinct points, h on the hull boundary);
//   * the edge list has 3m - 3 - h edges and equals the set of triangle sides; all collinear: no triangle, the sorted path;
//   * with no four points cocircular the Delaunay triangulation is unique: the set equals the brute force's set.
// Inputs: 1500 random sets of 1..9 points on a 5x5 grid (duplicates, collinear and cocircular everywhere), 1500 on a
// 2001x2001 grid (general position), fixed cases (grid, lattice circle, collinear, duplicates), and 300 sets of 60 points
// with coordinates near +-9e8, the largest the template claims, checked against a long double in-circle with an error bound.

#define main template_demo_main
#include "delaunay-triangulation.cpp"
#undef main

#include <cassert>
#include <cmath>
#include <cstdio>
#include <map>
#include <random>
#include <set>

namespace {

mt19937_64 rng(20261203);
ll rnd(ll lo, ll hi) { return lo + (ll)(rng() % (unsigned long long)(hi - lo + 1)); }

// Independent in-circle: det of rows (x, y, x^2 + y^2, 1), > 0 when d is inside the ccw circle a, b, c.
int brute_incircle(const Pt &a, const Pt &b, const Pt &c, const Pt &d) {
    const Pt *r[4] = {&a, &b, &c, &d};
    i128 m[4][4];
    for (int i = 0; i < 4; ++i) {
        m[i][0] = r[i]->x;
        m[i][1] = r[i]->y;
        m[i][2] = (i128)r[i]->x * r[i]->x + (i128)r[i]->y * r[i]->y;
        m[i][3] = 1;
    }
    // Laplace expansion along the last column.
    auto det3 = [&](int skip) {
        int rows[3], k = 0;
        for (int i = 0; i < 4; ++i)
            if (i != skip) rows[k++] = i;
        i128 s = 0;
        for (int c0 = 0; c0 < 3; ++c0) {
            int c1 = (c0 + 1) % 3, c2 = (c0 + 2) % 3;
            s += m[rows[0]][c0] * (m[rows[1]][c1] * m[rows[2]][c2] - m[rows[1]][c2] * m[rows[2]][c1]);
        }
        return s;
    };
    i128 det = -det3(0) + det3(1) - det3(2) + det3(3);
    return det > 0 ? 1 : det < 0 ? -1 : 0;
}

ll area2(const Pt &a, const Pt &b, const Pt &c) { return orient(a, b, c); }

// Convex hull boundary points (collinear boundary points included), counter-clockwise.
vector<Pt> hull_boundary(vector<Pt> p) {
    sort(p.begin(), p.end());
    p.erase(unique(p.begin(), p.end()), p.end());
    if (p.size() < 3) return p;
    vector<Pt> h;
    for (int pass = 0; pass < 2; ++pass) {
        size_t start = h.size();
        for (const Pt &q : p) {
            while (h.size() >= start + 2 && orient(h[h.size() - 2], h.back(), q) < 0) h.pop_back();
            h.push_back(q);
        }
        h.pop_back();
        reverse(p.begin(), p.end());
    }
    return h;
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

int checked = 0, unique_sets = 0;

void check(const vector<Pt> &pts, bool brute) {
    int n = (int)pts.size();
    Delaunay d = delaunay(pts);
    assert((int)d.rep.size() == n);
    vector<Pt> distinct;
    set<int> reps;
    for (int i = 0; i < n; ++i) {
        int r = d.rep[i];
        assert(0 <= r && r <= i && pts[r] == pts[i] && d.rep[r] == r);
        for (int j = 0; j < r; ++j) assert(!(pts[j] == pts[i]));   // the FIRST copy
        if (r == i) reps.insert(i), distinct.push_back(pts[i]);
    }
    int m = (int)distinct.size();
    for (auto &t : d.tris)
        for (int v : t) assert(reps.count(v));
    for (auto &e : d.edges) assert(e.first < e.second && reps.count(e.first) && reps.count(e.second));

    bool collinear = true;
    for (int i = 2; i < m; ++i)
        if (orient(distinct[0], distinct[1], distinct[i]) != 0) collinear = false;
    if (m < 3 || collinear) {
        assert(d.tris.empty());
        vector<int> byx(reps.begin(), reps.end());
        sort(byx.begin(), byx.end(), [&](int a, int b) { return pts[a] < pts[b]; });
        set<pair<int, int>> want;
        for (int i = 0; i + 1 < (int)byx.size(); ++i) want.insert({min(byx[i], byx[i + 1]), max(byx[i], byx[i + 1])});
        assert((set<pair<int, int>>(d.edges.begin(), d.edges.end()) == want) && (int)d.edges.size() == max(0, m - 1));
        ++checked;
        return;
    }

    vector<Pt> hull = hull_boundary(distinct);
    int h = (int)hull.size();
    ll hull2 = 0;
    for (int i = 1; i + 1 < h; ++i) hull2 += area2(hull[0], hull[i], hull[i + 1]);

    assert((int)d.tris.size() == 2 * m - 2 - h);
    assert((int)d.edges.size() == 3 * m - 3 - h);
    ll sum2 = 0;
    set<pair<int, int>> sides;
    vector<array<Pt, 3>> T;
    for (auto &t : d.tris) {
        const Pt &a = pts[t[0]], &b = pts[t[1]], &c = pts[t[2]];
        assert(area2(a, b, c) > 0);
        sum2 += area2(a, b, c);
        for (int k = 0; k < 3; ++k) sides.insert({min(t[k], t[(k + 1) % 3]), max(t[k], t[(k + 1) % 3])});
        T.push_back({a, b, c});
        if (brute)
            for (const Pt &q : distinct) assert(brute_incircle(a, b, c, q) <= 0);
    }
    assert(sum2 == hull2);
    assert((sides == set<pair<int, int>>(d.edges.begin(), d.edges.end())));
    if (brute) {
        for (size_t i = 0; i < T.size(); ++i)
            for (size_t j = i + 1; j < T.size(); ++j) assert(interiors_disjoint(T[i], T[j]));
        // O(n^4) brute force: every empty-circle triangle.
        vector<int> R(reps.begin(), reps.end());
        set<array<int, 3>> empty_tris;
        bool cocircular4 = false;
        for (int a = 0; a < m; ++a)
            for (int b = a + 1; b < m; ++b)
                for (int c = b + 1; c < m; ++c) {
                    int i = R[a], j = R[b], k = R[c];
                    ll o = orient(pts[i], pts[j], pts[k]);
                    if (o == 0) continue;
                    if (o < 0) swap(j, k);
                    bool empty = true;
                    for (int x : R) {
                        if (x == i || x == j || x == k) continue;
                        int s = brute_incircle(pts[i], pts[j], pts[k], pts[x]);
                        if (s > 0) empty = false;
                        if (s == 0) cocircular4 = true;
                    }
                    if (empty) {
                        array<int, 3> key = {i, j, k};
                        sort(key.begin(), key.end());
                        empty_tris.insert(key);
                    }
                }
        set<array<int, 3>> got;
        for (auto t : d.tris) {
            sort(t.begin(), t.end());
            assert(empty_tris.count(t));
            got.insert(t);
        }
        if (!cocircular4) assert(got == empty_tris), ++unique_sets;
    }
    ++checked;
}

vector<Pt> random_set(int n, ll lo, ll hi) {
    vector<Pt> p(n);
    for (auto &q : p) q = {rnd(lo, hi), rnd(lo, hi)};
    return p;
}

void large_coordinates() {
    const ll C = 900000000LL;
    for (int it = 0; it < 300; ++it) {
        vector<Pt> p;
        int shape = it % 3;
        for (int i = 0; i < 60; ++i) {
            if (shape == 0) p.push_back({rnd(-C, C), rnd(-C, C)});
            else if (shape == 1) p.push_back({rnd(0, 1) ? C - rnd(0, 1000) : -C + rnd(0, 1000), rnd(-C, C)});   // two thin walls
            else p.push_back({rnd(-C, -C + 5) * (rnd(0, 1) ? 1 : -1), rnd(-C, -C + 5) * (rnd(0, 1) ? 1 : -1)});   // the corners
        }
        Delaunay d = delaunay(p);
        // Euler count and area with exact integers; emptiness with long double where the sign is certain.
        vector<Pt> distinct;
        for (int i = 0; i < (int)p.size(); ++i)
            if (d.rep[i] == i) distinct.push_back(p[i]);
        vector<Pt> hull = hull_boundary(distinct);
        int m = (int)distinct.size(), h = (int)hull.size();
        bool collinear = true;
        for (int i = 2; i < m; ++i)
            if (orient(distinct[0], distinct[1], distinct[i]) != 0) collinear = false;
        if (collinear) continue;
        assert((int)d.tris.size() == 2 * m - 2 - h);
        i128 hull2 = 0, sum2 = 0;
        for (int i = 1; i + 1 < h; ++i) hull2 += orient(hull[0], hull[i], hull[i + 1]);
        for (auto &t : d.tris) {
            const Pt &a = p[t[0]], &b = p[t[1]], &c = p[t[2]];
            assert(orient(a, b, c) > 0);
            sum2 += orient(a, b, c);
            for (const Pt &q : distinct) {
                long double ax = a.x - q.x, ay = a.y - q.y, bx = b.x - q.x, by = b.y - q.y, cx = c.x - q.x, cy = c.y - q.y;
                long double la = ax * ax + ay * ay, lb = bx * bx + by * by, lc = cx * cx + cy * cy;
                long double det = la * (bx * cy - by * cx) + lb * (cx * ay - cy * ax) + lc * (ax * by - ay * bx);
                long double mag = fabsl(la) * (fabsl(bx * cy) + fabsl(by * cx)) + fabsl(lb) * (fabsl(cx * ay) + fabsl(cy * ax)) +
                                  fabsl(lc) * (fabsl(ax * by) + fabsl(ay * bx));
                if (fabsl(det) > mag * 1e-15L) assert((det > 0) == in_circle(a, b, c, q));
                assert(!in_circle(a, b, c, q));   // the circumcircle is empty
            }
        }
        assert(sum2 == hull2);
        ++checked;
    }
}

}  // namespace

int main() {
    // Fixed cases.
    check({}, true);
    check({{5, 5}}, true);
    check({{1, 1}, {1, 1}, {1, 1}}, true);                    // all duplicates
    check({{0, 0}, {3, 1}}, true);
    check({{0, 0}, {1, 1}, {2, 2}, {3, 3}, {1, 1}}, true);    // collinear with a duplicate
    check({{0, 0}, {0, 1}, {0, 2}, {0, 3}}, true);            // vertical line
    check({{0, 0}, {4, 0}, {4, 4}, {0, 4}}, true);            // cocircular square
    check({{0, 0}, {4, 0}, {4, 4}, {0, 4}, {2, 2}}, true);
    {
        vector<Pt> circle;   // the 12 lattice points on the circle of radius 5: all cocircular
        for (int x = -5; x <= 5; ++x)
            for (int y = -5; y <= 5; ++y)
                if (x * x + y * y == 25) circle.push_back({x, y});
        check(circle, true);
        circle.push_back({0, 0});
        check(circle, true);
    }
    {
        vector<Pt> grid;
        for (int x = 0; x < 6; ++x)
            for (int y = 0; y < 6; ++y) grid.push_back({x, y});
        check(grid, false);
        shuffle(grid.begin(), grid.end(), rng);
        check(grid, false);
    }
    {
        vector<Pt> line;   // a long collinear run plus one point off the line
        for (int i = 0; i < 20; ++i) line.push_back({i, 2 * i});
        check(line, false);
        line.push_back({3, 0});
        check(line, true);
    }
    for (int it = 0; it < 1500; ++it) check(random_set((int)rnd(1, 9), 0, 4), true);
    for (int it = 0; it < 1500; ++it) check(random_set((int)rnd(3, 9), -1000, 1000), true);
    for (int it = 0; it < 200; ++it) check(random_set((int)rnd(10, 40), -3, 3), false);
    large_coordinates();
    assert(unique_sets > 1000);
    printf("delaunay-triangulation: %d inputs checked, %d with a unique triangulation compared to the brute force\n",
           checked, unique_sets);
    return 0;
}
