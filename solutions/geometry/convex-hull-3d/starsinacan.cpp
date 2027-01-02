// Problem: Stars in a Can
// Judge: Kattis
// Source URL: https://open.kattis.com/problems/starsinacan
// Topic: geometry, 3D convex hull, minimum enclosing circle of a projection
// Idea: one base touches at least three stars and has all the others on one side: its plane is the plane of a hull face.
// For each face: the height is the largest distance from a star to the plane, and the radius is the radius of the minimum
// enclosing circle of the stars projected onto the plane (Welzl, expected O(n)). Only hull corners matter.
// Limits: 4 <= n <= 1000, |coordinates| <= 1000, no four stars coplanar, relative error 1e-6, 6 s.
// Time O(n^2) for the hull and expected O(n) for each of the at most 2n - 4 faces: O(n^2) in all. Memory 4 n^2 bytes = 4 MB.

#include <algorithm>
#include <array>
#include <cmath>
#include <cstdio>
#include <numeric>
#include <random>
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

struct P2 {
    double x, y;
};
double dist2(P2 a, P2 b) { return (a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y); }

// Squared radius of the minimum enclosing circle (Welzl); the points must be in random order.
double min_circle2(const vector<P2>& s) {
    P2 c = s[0];
    double r2 = 0;
    auto outside = [&](P2 q) { return dist2(c, q) > r2 * (1 + 1e-10) + 1e-12; };
    for (size_t i = 1; i < s.size(); ++i) {
        if (!outside(s[i])) continue;
        c = s[i], r2 = 0;
        for (size_t j = 0; j < i; ++j) {
            if (!outside(s[j])) continue;
            c = {(s[i].x + s[j].x) / 2, (s[i].y + s[j].y) / 2}, r2 = dist2(c, s[i]);
            for (size_t k = 0; k < j; ++k) {
                if (!outside(s[k])) continue;
                double bx = s[j].x - s[i].x, by = s[j].y - s[i].y, cx = s[k].x - s[i].x, cy = s[k].y - s[i].y;
                double d = 2 * (bx * cy - by * cx), B = bx * bx + by * by, C = cx * cx + cy * cy;
                c = {s[i].x + (cy * B - by * C) / d, s[i].y + (bx * C - cx * B) / d}, r2 = dist2(c, s[i]);
            }
        }
    }
    return r2;
}

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<P3> p(n);
    for (auto& a : p)
        if (scanf("%lld %lld %lld", &a.x, &a.y, &a.z) != 3) return 0;
    Hull3 H = convex_hull_3d(p);
    vector<int> corner;
    for (auto& f : H.faces) corner.insert(corner.end(), f.begin(), f.end());
    sort(corner.begin(), corner.end());
    corner.erase(unique(corner.begin(), corner.end()), corner.end());
    shuffle(corner.begin(), corner.end(), mt19937(20270101));
    double best = 1e300;
    vector<P2> s(corner.size());
    for (auto& f : H.faces) {
        const P3 &a = p[f[0]], &b = p[f[1]];
        V3 w = cross(a, b, p[f[2]]);
        double nx = w.x, ny = w.y, nz = w.z, len = sqrt(nx * nx + ny * ny + nz * nz);
        nx /= len, ny /= len, nz /= len;
        double ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, l = sqrt(ux * ux + uy * uy + uz * uz);
        ux /= l, uy /= l, uz /= l;                         // u and v = n x u: an orthonormal basis of the plane
        double vx = ny * uz - nz * uy, vy = nz * ux - nx * uz, vz = nx * uy - ny * ux, height = 0;
        for (size_t i = 0; i < corner.size(); ++i) {
            const P3& q = p[corner[i]];
            double x = q.x - a.x, y = q.y - a.y, z = q.z - a.z;
            height = max(height, -(nx * x + ny * y + nz * z));
            s[i] = {ux * x + uy * y + uz * z, vx * x + vy * y + vz * z};
        }
        best = min(best, height * min_circle2(s));
    }
    printf("%.10f\n", best * acos(-1.0));
    return 0;
}
