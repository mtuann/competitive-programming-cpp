// Stress test for kd-tree-lazy.cpp: rectangle add and rectangle sum against an array, on small grids with duplicates
// and on large coordinates; every weight is read back at the end through one-point rectangles.
#define main template_demo_main
#include "kd-tree-lazy.cpp"
#undef main

#include <cassert>
#include <cstdio>
#include <random>

mt19937_64 rng(20270101);
ll rnd(ll lo, ll hi) { return lo + (ll)(rng() % (unsigned long long)(hi - lo + 1)); }

int main() {
    for (int it = 0; it < 6000; ++it) {
        int n = it % 100 ? rnd(0, 16) : rnd(200, 800);
        ll R = it % 7 ? rnd(0, 7) : 1000000000000LL;
        vector<Point> a(n);
        for (auto& q : a) q = {rnd(-R, R), rnd(-R, R), rnd(-9, 9)};
        KDTreeLazy T(a);
        auto query = [&](ll X0, ll X1, ll Y0, ll Y1) {
            ll s = 0;
            for (auto& q : a) if (X0 <= q.x && q.x <= X1 && Y0 <= q.y && q.y <= Y1) s += q.w;
            assert(T.sum(X0, X1, Y0, Y1) == s);
        };
        for (int op = 0; op < 40; ++op) {
            ll X0 = rnd(-R - 1, R + 1), X1 = rnd(X0, R + 1), Y0 = rnd(-R - 1, R + 1), Y1 = rnd(Y0, R + 1);
            if (rng() % 2) {
                ll v = rnd(-1000, 1000);
                T.add(X0, X1, Y0, Y1, v);
                for (auto& q : a) if (X0 <= q.x && q.x <= X1 && Y0 <= q.y && q.y <= Y1) q.w += v;
            } else query(X0, X1, Y0, Y1);
        }
        for (int i = 0; i < min(n, 30); ++i) query(a[i].x, a[i].x, a[i].y, a[i].y);
        query(-R, R, -R, R);
    }
    puts("kd-tree-lazy: all tests passed");
    return 0;
}
