// Brute force for Panda Preserve, O(n^4): no Delaunay, no Voronoi diagram.
// The farthest point from its nearest site is a corner of (Voronoi cell ∩ polygon), so it is equidistant from three sites
// (a circumcenter of some triple) or equidistant from two sites and on a polygon edge (a perpendicular bisector crossing
// an edge), or a polygon vertex. Try every such point that lies in the polygon and evaluate its nearest site directly.

#include <algorithm>
#include <cmath>
#include <cstdio>
#include <vector>

using namespace std;

using ld = long double;

int n;
vector<ld> X, Y;

ld nearest(ld qx, ld qy) {
    ld m = 1e30L;
    for (int k = 0; k < n; ++k) m = min(m, hypotl(qx - X[k], qy - Y[k]));
    return m;
}

bool inside(ld qx, ld qy) {
    bool in = false;
    for (int i = 0; i < n; ++i) {
        int j = (i + 1) % n;
        ld ex = X[j] - X[i], ey = Y[j] - Y[i];
        ld cr = ex * (qy - Y[i]) - ey * (qx - X[i]);
        ld dot = (qx - X[i]) * ex + (qy - Y[i]) * ey;
        if (fabsl(cr) <= 1e-9L * sqrtl(ex * ex + ey * ey) && dot >= -1e-9L && dot <= ex * ex + ey * ey + 1e-9L) return true;
        if ((Y[i] > qy) != (Y[j] > qy) && qx < X[i] + (qy - Y[i]) * ex / ey) in = !in;
    }
    return in;
}

int main() {
    if (scanf("%d", &n) != 1) return 0;
    X.resize(n), Y.resize(n);
    for (int i = 0; i < n; ++i) {
        long long x, y;
        scanf("%lld %lld", &x, &y);
        X[i] = x, Y[i] = y;
    }
    ld best = 0;
    // Circumcenters of all triples.
    for (int i = 0; i < n; ++i)
        for (int j = i + 1; j < n; ++j)
            for (int k = j + 1; k < n; ++k) {
                ld bx = X[j] - X[i], by = Y[j] - Y[i], cx = X[k] - X[i], cy = Y[k] - Y[i];
                ld d = 2 * (bx * cy - by * cx);
                if (d == 0) continue;
                ld b2 = bx * bx + by * by, c2 = cx * cx + cy * cy;
                ld qx = X[i] + (cy * b2 - by * c2) / d, qy = Y[i] + (bx * c2 - cx * b2) / d;
                if (inside(qx, qy)) best = max(best, nearest(qx, qy));
            }
    // Perpendicular bisector of every pair crossed with every polygon edge.
    for (int i = 0; i < n; ++i)
        for (int j = i + 1; j < n; ++j) {
            ld mx = (X[i] + X[j]) / 2, my = (Y[i] + Y[j]) / 2, dx = -(Y[j] - Y[i]), dy = X[j] - X[i];
            for (int e = 0; e < n; ++e) {
                int f = (e + 1) % n;
                ld ex = X[f] - X[e], ey = Y[f] - Y[e];
                ld den = dx * ey - dy * ex;
                if (den == 0) continue;
                ld u = ((X[e] - mx) * dy - (Y[e] - my) * dx) / den;
                if (u < -1e-12L || u > 1 + 1e-12L) continue;
                best = max(best, nearest(X[e] + u * ex, Y[e] + u * ey));
            }
        }
    printf("%.9Lf\n", best);
    return 0;
}
