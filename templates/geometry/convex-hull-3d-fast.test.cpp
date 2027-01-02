// Stress test for convex-hull-3d-fast.cpp: against the O(n^2) template convex-hull-3d.cpp (which has its own brute force).
//  1. random sets on tiny grids (duplicates, collinear, coplanar), 1 <= n <= 40: same dim, volume, area, corners, edges, facets;
//  2. closed surface (every directed edge once, its reverse once) and every point below every face, n up to 400;
//  3. 60 000 points: uniform in a cube, on a sphere, on a grid, sorted input; closed surface and Euler's formula.
#include <algorithm>
#include <array>
#include <cassert>
#include <chrono>
#include <cmath>
#include <cstdio>
#include <iostream>
#include <iterator>
#include <map>
#include <numeric>
#include <random>
#include <set>
#include <utility>
#include <vector>

#define main template_demo_main
namespace slow {
#include "convex-hull-3d.cpp"
}
#include "convex-hull-3d-fast.cpp"
#undef main

mt19937_64 trng(20270102);
ll rnd(ll lo, ll hi) { return lo + (ll)(trng() % (unsigned long long)(hi - lo + 1)); }

void check_closed(const Hull3& H) {
    vector<pair<int, int>> e, r;
    vector<int> used;
    for (auto& f : H.faces)
        for (int k = 0; k < 3; ++k) e.push_back({f[k], f[(k + 1) % 3]}), r.push_back({f[(k + 1) % 3], f[k]}), used.push_back(f[k]);
    sort(e.begin(), e.end()), sort(r.begin(), r.end()), sort(used.begin(), used.end());
    assert(e == r && unique(e.begin(), e.end()) == e.end());
    int V = unique(used.begin(), used.end()) - used.begin();
    assert((int)H.faces.size() == 2 * V - 4);
}

void compare(const vector<P3>& p) {
    vector<slow::P3> q;
    for (auto& a : p) q.push_back({a.x, a.y, a.z});
    slow::Hull3 S = slow::convex_hull_3d(q);
    Hull3 H = fast_hull_3d(p);
    assert(H.dim == S.dim);
    if (H.dim < 3) {
        assert(H.faces.empty());
        return;
    }
    check_closed(H);
    for (auto& f : H.faces)
        for (auto& a : p) assert(vol6(p[f[0]], p[f[1]], p[f[2]], a) <= 0);
    slow::Hull3 K;
    K.dim = 3, K.faces = H.faces;
    assert(slow::volume6(q, K) == slow::volume6(q, S));
    long double A = slow::surface_area(q, K), B = slow::surface_area(q, S);
    assert(fabsl(A - B) <= 1e-9L * B);
    auto T = slow::true_faces(q, K), U = slow::true_faces(q, S);
    assert(T.vertices == U.vertices && T.edges == U.edges && T.facets == U.facets);
}

int main() {
    for (int it = 0; it < 6000; ++it) {
        int n = rnd(1, it % 3 ? 10 : 40), r = rnd(1, 5);
        vector<P3> p(n);
        for (auto& q : p) q = {rnd(-r, r), rnd(-r, r), it % 50 == 0 ? 0 : rnd(-r, r)};
        compare(p);
    }
    for (int it = 0; it < 30; ++it) {
        ll C = it % 3 == 0 ? 1000000000000LL : it % 3 == 1 ? 1000 : 8;
        vector<P3> p(rnd(200, 400));
        for (auto& q : p) {
            q = {rnd(-C, C), rnd(-C, C), rnd(-C, C)};
            if (it % 2) (trng() % 3 == 0 ? q.x : trng() % 2 ? q.y : q.z) = rnd(0, 1) ? C : -C;  // on the cube's surface
        }
        compare(p);
    }
    const int N = 60000;
    for (int shape = 0; shape < 4; ++shape) {
        vector<P3> p(N);
        for (int i = 0; i < N; ++i) {
            if (shape == 0 || shape == 3) p[i] = {rnd(-1000000, 1000000), rnd(-1000000, 1000000), rnd(-1000000, 1000000)};
            if (shape == 1) {
                long double a = rnd(0, 1000000000) / 1e9L * 2 * acosl(-1.0L), z = rnd(-1000000000, 1000000000) / 1e9L, s = sqrtl(1 - z * z), R = 1e9L;
                p[i] = {llroundl(R * s * cosl(a)), llroundl(R * s * sinl(a)), llroundl(R * z)};
            }
            if (shape == 2) p[i] = {i % 40, i / 40 % 40, i / 1600};
        }
        if (shape == 3) sort(p.begin(), p.end(), [](const P3& a, const P3& b) { return a.x < b.x; });
        Hull3 H = fast_hull_3d(p);
        assert(H.dim == 3);
        check_closed(H);
    }
    puts("convex-hull-3d-fast: all tests passed");
    return 0;
}
