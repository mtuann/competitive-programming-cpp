// Problem: Codeforces 106E - Space Rescuers
// Judge: Codeforces
// Source URL: https://codeforces.com/problemset/problem/106/E
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/advanced/gradient-descent/spacerescuers/
//
// Variant: Welzl's algorithm (iterative, move-to-front free form) for the smallest enclosing ball in 3D.
// The smallest ball is unique and is fixed by at most 4 points on its boundary. Shuffle the points; whenever a
// point lies outside the current ball, it must be on the boundary of the ball of the points seen so far, so
// rebuild that ball with it fixed (and recursively with 2, 3, 4 fixed points). Expected O(n) ball updates.
// Balls through 2, 3 and 4 points: midpoint, circumcenter of a triangle, solution of a 3x3 linear system.
// Floating point (long double) with a small tolerance in the "outside" test; degenerate triples / quadruples
// (collinear, coplanar) fall back to the best ball through fewer of the fixed points.
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <random>
#include <vector>

using namespace std;
typedef long double ld;

struct P {
    ld x, y, z;
};
P operator+(P a, P b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; }
P operator-(P a, P b) { return {a.x - b.x, a.y - b.y, a.z - b.z}; }
P operator*(P a, ld k) { return {a.x * k, a.y * k, a.z * k}; }
ld dot(P a, P b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
P cross(P a, P b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }
ld dist(P a, P b) { return sqrtl(dot(a - b, a - b)); }

struct Ball {
    P c;
    ld r;
};
const ld EPS = 1e-9;

vector<P> pts;
bool outside(const Ball &b, const P &p) { return dist(b.c, p) > b.r + EPS; }

Ball ball2(P a, P b) {
    P c = (a + b) * 0.5L;
    return {c, dist(c, a)};
}

Ball ball3(P a, P b, P c) {
    P u = b - a, v = c - a, w = cross(u, v);
    ld ww = dot(w, w);
    if (ww < 1e-12L) {  // collinear: the ball of the farthest pair
        Ball best = ball2(a, b);
        for (Ball t : {ball2(a, c), ball2(b, c)})
            if (t.r > best.r) best = t;
        return best;
    }
    P center = a + (cross(w, u) * dot(v, v) + cross(v, w) * dot(u, u)) * (1.0L / (2 * ww));
    return {center, dist(center, a)};
}

Ball ball4(P a, P b, P c, P d) {
    // 2 (q - a) . x = |q|^2 - |a|^2 for q = b, c, d
    P r1 = (b - a) * 2, r2 = (c - a) * 2, r3 = (d - a) * 2;
    ld k1 = dot(b, b) - dot(a, a), k2 = dot(c, c) - dot(a, a), k3 = dot(d, d) - dot(a, a);
    ld det = dot(r1, cross(r2, r3));
    if (fabsl(det) < 1e-9L) {  // coplanar: the best of the balls through three of the points that holds all four
        Ball best{{0, 0, 0}, -1};
        P q[4] = {a, b, c, d};
        for (int skip = 0; skip < 4; ++skip) {
            P t[3];
            int m = 0;
            for (int i = 0; i < 4; ++i)
                if (i != skip) t[m++] = q[i];
            Ball cand = ball3(t[0], t[1], t[2]);
            if (!outside(cand, q[skip]) && (best.r < 0 || cand.r < best.r)) best = cand;
        }
        return best.r >= 0 ? best : ball3(a, b, c);
    }
    P center = (cross(r2, r3) * k1 + cross(r3, r1) * k2 + cross(r1, r2) * k3) * (1.0L / det);
    return {center, dist(center, a)};
}

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    pts.resize(n);
    for (P &p : pts) {
        int x, y, z;
        scanf("%d %d %d", &x, &y, &z);
        p = {(ld)x, (ld)y, (ld)z};
    }
    mt19937 rng(20261205);
    shuffle(pts.begin(), pts.end(), rng);

    Ball b{pts[0], 0};
    for (int i = 1; i < n; ++i) {
        if (!outside(b, pts[i])) continue;
        b = {pts[i], 0};  // pts[i] is on the boundary of the ball of pts[0..i]
        for (int j = 0; j < i; ++j) {
            if (!outside(b, pts[j])) continue;
            b = ball2(pts[i], pts[j]);
            for (int k = 0; k < j; ++k) {
                if (!outside(b, pts[k])) continue;
                b = ball3(pts[i], pts[j], pts[k]);
                for (int l = 0; l < k; ++l) {
                    if (!outside(b, pts[l])) continue;
                    b = ball4(pts[i], pts[j], pts[k], pts[l]);
                }
            }
        }
    }
    printf("%.10f %.10f %.10f\n", (double)b.c.x, (double)b.c.y, (double)b.c.z);
    return 0;
}
