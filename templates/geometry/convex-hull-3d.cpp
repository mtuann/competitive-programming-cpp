// Template: 3D convex hull, O(n^2) incremental algorithm with exact integer predicates
// Signal: points in space and "surface area / volume of the convex hull", "the smallest convex body around the points",
//         "distance from an inside point to the surface", "a plane with every point on one side".
// Assumes: integer coordinates with |x|, |y|, |z| <= 10^12 (every sign is exact in __int128, the bound is derived on the topic
//          page); points in a 0-based vector<P3>, any order, duplicates and coplanar points allowed.
// Exposes: P3, cross(a, b, c), vol6(a, b, c, d) (> 0: d sees the face a b c), Hull3 convex_hull_3d(p) with
//          dim   : 0 one point, 1 all collinear, 2 all coplanar, 3 a solid;
//          faces : when dim == 3, triangles {i, j, k} of input indices, counter-clockwise seen from outside, that triangulate
//                  the surface (a flat facet with m corners is cut into several triangles); empty when dim < 3;
//          volume6(p, H), surface_area(p, H), centroid(p, H), locate(p, H, q) in {1 inside, 0 on the surface, -1 outside},
//          true_faces(p, H): coplanar triangles merged, with the real numbers of vertices, edges and facets.
// Complexity: O(n^2) time (each point is tested against at most 2n - 4 triangles), O(n^2) memory for the edge table
//             (4 n^2 bytes: 16 MB at n = 2000).
// Main trap: rounded signs: coplanar triangles must all get the same answer, or the surface tears; keep vol6 exact (it grows
//            like coordinate^3, so long long is not enough beyond 5 * 10^5).
// Demo input: n, then n lines "x y z". Demo output: dim, the numbers of triangles, vertices, edges and facets, area, volume.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/geometry/convex-hull-3d/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/geometry/convex-hull-3d/p4724/

#include <algorithm>
#include <array>
#include <cmath>
#include <cstdio>
#include <iostream>
#include <map>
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

// Six times the volume: every tetrahedron p[0] + face has a volume >= 0, because p[0] is in the hull.
i128 volume6(const vector<P3>& p, const Hull3& H) {
    i128 s = 0;
    for (auto& f : H.faces) s -= vol6(p[f[0]], p[f[1]], p[f[2]], p[0]);
    return s;
}

long double surface_area(const vector<P3>& p, const Hull3& H) {
    long double s = 0;
    for (auto& f : H.faces) {
        V3 w = cross(p[f[0]], p[f[1]], p[f[2]]);
        long double x = w.x, y = w.y, z = w.z;
        s += sqrtl(x * x + y * y + z * z) / 2;
    }
    return s;
}

// Center of mass of the solid (dim == 3): the average of the tetrahedron centroids, weighted by volume.
array<long double, 3> centroid(const vector<P3>& p, const Hull3& H) {
    long double sx = 0, sy = 0, sz = 0, s = 0;
    const P3& o = p[0];
    for (auto& f : H.faces) {
        const P3 &a = p[f[0]], &b = p[f[1]], &c = p[f[2]];
        long double w = -vol6(a, b, c, o);
        s += w;
        sx += w * ((long double)(a.x - o.x) + (b.x - o.x) + (c.x - o.x)) / 4;
        sy += w * ((long double)(a.y - o.y) + (b.y - o.y) + (c.y - o.y)) / 4;
        sz += w * ((long double)(a.z - o.z) + (b.z - o.z) + (c.z - o.z)) / 4;
    }
    return {o.x + sx / s, o.y + sy / s, o.z + sz / s};
}

int locate(const vector<P3>& p, const Hull3& H, const P3& q) {  // dim == 3, O(faces)
    int res = 1;
    for (auto& f : H.faces) {
        i128 v = vol6(p[f[0]], p[f[1]], p[f[2]], q);
        if (v > 0) return -1;
        if (v == 0) res = 0;
    }
    return res;
}

struct TrueFaces {
    int vertices = 0, edges = 0, facets = 0;
    vector<int> facet;                                     // facet[t] = number of the flat facet that contains triangle t
};

TrueFaces true_faces(const vector<P3>& p, const Hull3& H) {  // dim == 3, O(n log n)
    int m = H.faces.size();
    vector<int> par(m);
    iota(par.begin(), par.end(), 0);
    auto find = [&](int x) {
        while (par[x] != x) x = par[x] = par[par[x]];
        return x;
    };
    map<pair<int, int>, int> owner;                        // directed edge -> triangle
    for (int t = 0; t < m; ++t)
        for (int k = 0; k < 3; ++k) owner[{H.faces[t][k], H.faces[t][(k + 1) % 3]}] = t;
    for (auto& [e, t] : owner) {
        int s = owner[{e.second, e.first}];                // the triangle on the other side of the edge
        int far = H.faces[s][0] + H.faces[s][1] + H.faces[s][2] - e.first - e.second;
        auto& f = H.faces[t];
        if (vol6(p[f[0]], p[f[1]], p[f[2]], p[far]) == 0) par[find(s)] = find(t);
    }
    TrueFaces T;
    T.facet.assign(m, -1);
    map<int, int> number;
    vector<vector<int>> at(p.size());                      // at[v] = facets that meet at v
    for (int t = 0; t < m; ++t) {
        T.facet[t] = number.insert({find(t), (int)number.size()}).first->second;
        for (int v : H.faces[t]) at[v].push_back(T.facet[t]);
    }
    for (auto& l : at) {
        sort(l.begin(), l.end());
        T.vertices += unique(l.begin(), l.end()) - l.begin() >= 3;  // 1: inside a facet, 2: inside an edge, >= 3: a corner
    }
    T.facets = number.size();
    T.edges = T.vertices + T.facets - 2;                   // Euler's formula
    return T;
}

int main() {
    int n;
    if (!(cin >> n)) return 0;
    vector<P3> p(n);
    for (auto& q : p) cin >> q.x >> q.y >> q.z;
    Hull3 H = convex_hull_3d(p);
    printf("dim %d\n", H.dim);
    if (H.dim < 3) return 0;
    TrueFaces T = true_faces(p, H);
    printf("triangles %d, vertices %d, edges %d, facets %d\n", (int)H.faces.size(), T.vertices, T.edges, T.facets);
    printf("area %.6Lf volume %.6Lf\n", surface_area(p, H), (long double)volume6(p, H) / 6);
    return 0;
}
