// Brute force for Kattis starsinacan: every plane through three stars with all stars on one side is the plane of a base; the
// minimum enclosing circle of the projections comes from every pair (as a diameter) and every triple (circumcircle) that
// contains all of them. O(n^3 * n^4) in the worst case; no incremental hull, no Welzl.
#include <cmath>
#include <cstdio>
#include <vector>

using namespace std;

using ld = long double;
struct P {
    long long x, y, z;
};
struct Q {
    ld x, y;
};
ld d2(Q a, Q b) { return (a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y); }

ld circle2(const vector<Q>& s) {
    int n = s.size();
    ld best = 1e300;
    auto consider = [&](Q c, ld r2) {
        if (r2 >= best) return;
        for (auto& q : s)
            if (d2(c, q) > r2 * (1 + 1e-9L) + 1e-9L) return;
        best = r2;
    };
    for (int a = 0; a < n; ++a)
        for (int b = a + 1; b < n; ++b) {
            consider({(s[a].x + s[b].x) / 2, (s[a].y + s[b].y) / 2}, d2(s[a], s[b]) / 4);
            for (int c = b + 1; c < n; ++c) {
                ld bx = s[b].x - s[a].x, by = s[b].y - s[a].y, cx = s[c].x - s[a].x, cy = s[c].y - s[a].y, d = 2 * (bx * cy - by * cx);
                if (fabsl(d) < 1e-12L) continue;
                ld B = bx * bx + by * by, C = cx * cx + cy * cy, ux = (cy * B - by * C) / d, uy = (bx * C - cx * B) / d;
                consider({s[a].x + ux, s[a].y + uy}, ux * ux + uy * uy);
            }
        }
    return best;
}

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<P> p(n);
    for (auto& a : p) scanf("%lld %lld %lld", &a.x, &a.y, &a.z);
    ld best = 1e300;
    for (int a = 0; a < n; ++a)
        for (int b = a + 1; b < n; ++b)
            for (int c = b + 1; c < n; ++c) {
                long long ux = p[b].x - p[a].x, uy = p[b].y - p[a].y, uz = p[b].z - p[a].z, vx = p[c].x - p[a].x, vy = p[c].y - p[a].y, vz = p[c].z - p[a].z;
                long long nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, hi = 0, lo = 0;
                for (auto& q : p) {
                    long long v = nx * (q.x - p[a].x) + ny * (q.y - p[a].y) + nz * (q.z - p[a].z);
                    hi = max(hi, v), lo = min(lo, v);
                }
                if (hi > 0 && lo < 0) continue;
                ld len = sqrtl((ld)nx * nx + (ld)ny * ny + (ld)nz * nz), h = (hi - lo) / len;
                ld ul = sqrtl((ld)ux * ux + (ld)uy * uy + (ld)uz * uz);
                ld wx = (ny * uz - nz * uy) / len / ul, wy = (nz * ux - nx * uz) / len / ul, wz = (nx * uy - ny * ux) / len / ul;
                vector<Q> s;
                for (auto& q : p) {
                    ld x = q.x - p[a].x, y = q.y - p[a].y, z = q.z - p[a].z;
                    s.push_back({(ux * x + uy * y + uz * z) / ul, wx * x + wy * y + wz * z});
                }
                best = min(best, h * circle2(s));
            }
    printf("%.10Lf\n", best * acosl(-1.0L));
    return 0;
}
