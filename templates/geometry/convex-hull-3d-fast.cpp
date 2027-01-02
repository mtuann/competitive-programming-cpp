// Template: 3D convex hull, randomized incremental algorithm with conflict lists, expected O(n log n), exact integer predicates
// Signal: the same tasks as convex-hull-3d.cpp when n is too large for O(n^2): n from about 10^4 to a few 10^5 points in space.
// Assumes: integer coordinates with |x|, |y|, |z| <= 10^12 (exact in __int128); points in a 0-based vector<P3>, any order,
//          duplicates and coplanar points allowed.
// Exposes: P3, cross(a, b, c), vol6(a, b, c, d) (> 0: d sees the face a b c), Hull3 fast_hull_3d(p) with the same meaning as
//          convex_hull_3d: dim in 0..3, faces = outward triangles {i, j, k} of input indices (empty when dim < 3);
//          volume6, surface_area, centroid, locate and true_faces of convex-hull-3d.cpp work on it unchanged.
// Complexity: expected O(n log n) time and memory for points with no four coplanar (the proof is on the topic page).
// Main trap: no random shuffle (sorted points make it quadratic); a new face must read the lists of BOTH faces at its edge.
// Demo input: n, then n lines "x y z". Demo output: dim and the number of triangles.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/geometry/convex-hull-3d/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/geometry/convex-hull-3d/p18531/

#include <algorithm>
#include <array>
#include <chrono>
#include <cstdio>
#include <iostream>
#include <iterator>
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
V3 cross(const P3& a, const P3& b, const P3& c) {
    i128 ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, vx = c.x - a.x, vy = c.y - a.y, vz = c.z - a.z;
    return {uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx};
}
i128 vol6(const P3& a, const P3& b, const P3& c, const P3& d) {
    V3 w = cross(a, b, c);
    return w.x * (d.x - a.x) + w.y * (d.y - a.y) + w.z * (d.z - a.z);
}

struct Hull3 {
    int dim = 0;
    vector<array<int, 3>> faces;
};

struct Face {
    array<int, 3> v;                                       // positions in the insertion order, counter-clockwise from outside
    array<int, 3> nb;                                      // nb[k] = the face across the edge v[k] -> v[k + 1]
    vector<int> conf;                                      // conflict list: later points that see this face, increasing
    int dead = 0;                                          // step that deleted the face, 0 = alive
};

Hull3 fast_hull_3d(const vector<P3>& p) {
    static mt19937_64 rng(chrono::steady_clock::now().time_since_epoch().count());
    int n = p.size();
    Hull3 H;
    vector<int> id(n);
    iota(id.begin(), id.end(), 0);
    shuffle(id.begin(), id.end(), rng);                    // the expected bound needs a random order
    for (int i = 1; i < n && H.dim < 3; ++i) {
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
    vector<P3> a(n);                                       // a[t] = the point inserted at step t
    for (int t = 0; t < n; ++t) a[t] = p[id[t]];

    vector<Face> F;
    vector<vector<int>> sees(n);                           // sees[t] = faces that point t sees (some may be dead)
    auto add = [&](array<int, 3> v, array<int, 3> nb, const vector<int>& candidates) {
        F.push_back({v, nb, {}, 0});
        for (int q : candidates)
            if (vol6(a[v[0]], a[v[1]], a[v[2]], a[q]) > 0) F.back().conf.push_back(q), sees[q].push_back(F.size() - 1);
    };
    vector<int> later(n - 4), start(n), cand;
    iota(later.begin(), later.end(), 4);
    add({0, 1, 2}, {1, 2, 3}, later);
    add({1, 0, 3}, {0, 3, 2}, later);
    add({2, 1, 3}, {0, 1, 3}, later);
    add({0, 2, 3}, {0, 2, 1}, later);
    for (int t = 4; t < n; ++t) {
        vector<int> seen;
        for (int f : sees[t])
            if (!F[f].dead) F[f].dead = t, seen.push_back(f);
        vector<int>().swap(sees[t]);
        int first = F.size();
        for (int f : seen)
            for (int k = 0; k < 3; ++k) {
                int g = F[f].nb[k];
                if (F[g].dead) continue;                   // both sides deleted: not on the horizon
                int u = F[f].v[k], v = F[f].v[(k + 1) % 3];
                for (int j = 0; j < 3; ++j)
                    if (F[g].v[j] == v && F[g].v[(j + 1) % 3] == u) F[g].nb[j] = F.size();
                cand.clear();                              // whoever sees the new face sees f or g
                set_union(F[f].conf.begin(), F[f].conf.end(), F[g].conf.begin(), F[g].conf.end(), back_inserter(cand));
                start[u] = F.size();
                add({u, v, t}, {g, -1, -1}, cand);
            }
        for (int f = first; f < (int)F.size(); ++f) {      // glue the new faces around t: u v t next to v w t
            int g = start[F[f].v[1]];
            F[f].nb[1] = g, F[g].nb[2] = f;
        }
        for (int f : seen) vector<int>().swap(F[f].conf);
    }
    for (auto& f : F)
        if (!f.dead) H.faces.push_back({id[f.v[0]], id[f.v[1]], id[f.v[2]]});
    return H;
}

int main() {
    int n;
    if (!(cin >> n)) return 0;
    vector<P3> p(n);
    for (auto& q : p) cin >> q.x >> q.y >> q.z;
    Hull3 H = fast_hull_3d(p);
    printf("dim %d, triangles %d\n", H.dim, (int)H.faces.size());
    return 0;
}
