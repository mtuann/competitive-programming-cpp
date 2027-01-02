// Problem: P4724 【模板】三维凸包 (3D convex hull)
// Judge: Luogu
// Source URL: https://www.luogu.com.cn/problem/P4724
// Topic: geometry, 3D convex hull (O(n^2) incremental algorithm)
// Idea: insert the points one by one; delete the triangles the new point sees and join it to the horizon. Differences are at
// most 2 * 10^9, so six times a volume is below 48 * 10^27: every sign is exact in __int128. Surface area = sum of the areas
// of the triangles; volume = sum of the tetrahedra from one input point to every triangle (exact sum, one division).
// Equal, collinear and coplanar points need no special case: a triangle is deleted only when it is strictly seen.
// Limits: 4 <= n <= 2000, |coordinates| <= 10^9, relative or absolute error 10^-9, 1 s, 512 MB.
// Time O(n^2), memory 4 n^2 bytes = 16 MB.

#include <algorithm>
#include <array>
#include <cmath>
#include <cstdio>
#include <numeric>
#include <utility>
#include <vector>

using namespace std;

using ll = long long;
using i128 = __int128;

struct P3 {
    ll x, y, z;
};
struct V3 {
    i128 x, y, z;
};

// (b - a) x (c - a): normal of the triangle a b c, towards the side from which a, b, c turn counter-clockwise.
V3 cross(const P3& a, const P3& b, const P3& c) {
    i128 ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, vx = c.x - a.x, vy = c.y - a.y, vz = c.z - a.z;
    return {uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx};
}
// Six times the signed volume of the tetrahedron a b c d: > 0 when d is on the side the normal of a b c points to.
i128 vol6(const P3& a, const P3& b, const P3& c, const P3& d) {
    V3 w = cross(a, b, c);
    return w.x * (d.x - a.x) + w.y * (d.y - a.y) + w.z * (d.z - a.z);
}

struct Hull3 {
    int dim = 0;
    vector<array<int, 3>> faces;
};

Hull3 convex_hull_3d(const vector<P3>& p) {
    int n = p.size();
    Hull3 H;
    vector<int> id(n);                                     // insertion order; id[0..3] will be a tetrahedron
    iota(id.begin(), id.end(), 0);
    for (int i = 1; i < n && H.dim < 3; ++i) {             // does p[id[i]] leave the point / line / plane found so far?
        const P3 &o = p[id[0]], &q = p[id[i]];
        bool grows;
        if (H.dim == 0) grows = q.x != o.x || q.y != o.y || q.z != o.z;
        else if (H.dim == 1) {
            V3 w = cross(o, p[id[1]], q);
            grows = w.x != 0 || w.y != 0 || w.z != 0;
        } else grows = vol6(o, p[id[1]], p[id[2]], q) != 0;
        if (grows) swap(id[++H.dim], id[i]);
    }
    if (H.dim < 3) return H;
    if (vol6(p[id[0]], p[id[1]], p[id[2]], p[id[3]]) > 0) swap(id[1], id[2]);
    int a = id[0], b = id[1], c = id[2], d = id[3];
    H.faces = {{a, b, c}, {b, a, d}, {c, b, d}, {a, c, d}};  // outward: d is below a b c
    vector<int> stamp((size_t)n * n, 0);                   // stamp[u * n + v] = last step that deleted the face with edge u -> v
    for (int t = 4; t < n; ++t) {
        int q = id[t];
        vector<array<int, 3>> keep, seen;
        for (auto& f : H.faces) (vol6(p[f[0]], p[f[1]], p[f[2]], p[q]) > 0 ? seen : keep).push_back(f);
        if (seen.empty()) continue;                        // q is inside or on the surface
        for (auto& f : seen)
            for (int k = 0; k < 3; ++k) stamp[(size_t)f[k] * n + f[(k + 1) % 3]] = t;
        for (auto& f : seen)
            for (int k = 0; k < 3; ++k) {
                int u = f[k], v = f[(k + 1) % 3];
                if (stamp[(size_t)v * n + u] != t) keep.push_back({u, v, q});  // the face behind u -> v stays: horizon
            }
        H.faces.swap(keep);
    }
    return H;
}

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<P3> p(n);
    for (auto& q : p)
        if (scanf("%lld %lld %lld", &q.x, &q.y, &q.z) != 3) return 0;
    Hull3 H = convex_hull_3d(p);
    i128 vol = 0;                                          // six times the volume, exact
    long double area = 0;
    for (auto& f : H.faces) {
        const P3 &a = p[f[0]], &b = p[f[1]], &c = p[f[2]];
        V3 w = cross(a, b, c);
        long double x = w.x, y = w.y, z = w.z;
        area += sqrtl(x * x + y * y + z * z) / 2;
        vol -= vol6(a, b, c, p[0]);                        // p[0] is behind or on every face: each term is >= 0
    }
    printf("%.12Lf %.12Lf\n", area, (long double)vol / 6);
    return 0;
}
