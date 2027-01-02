// Stress test for kd-forest.cpp: random inserts (from an empty or a bulk-built forest) mixed with sum and nearest
// against a brute force; after every insert the trees are the binary digits of n and every box and sum is exact;
// the total size of all rebuilt trees over n = 2^k inserts is exactly (k + 2) 2^(k-1).
#define main template_demo_main
#include "kd-forest.cpp"
#undef main

#include <cassert>
#include <cstdio>
#include <random>

mt19937_64 rng(20270101);
ll rnd(ll lo, ll hi) { return lo + (ll)(rng() % (unsigned long long)(hi - lo + 1)); }

void check_tree(const KDForest& F, int l, int r, int axis) {
    if (l >= r) return;
    int m = (l + r) / 2;
    ll x0 = F.p[l].x, x1 = x0, y0 = F.p[l].y, y1 = y0, s = 0;
    for (int i = l; i < r; ++i) {
        ll a = axis ? F.p[i].y : F.p[i].x, b = axis ? F.p[m].y : F.p[m].x;
        assert(i < m ? a <= b : a >= b);
        x0 = min(x0, F.p[i].x), x1 = max(x1, F.p[i].x), y0 = min(y0, F.p[i].y), y1 = max(y1, F.p[i].y), s += F.p[i].w;
    }
    const auto& b = F.t[m];
    assert(b.x0 == x0 && b.x1 == x1 && b.y0 == y0 && b.y1 == y1 && b.sum == s);
    check_tree(F, l, m, !axis);
    check_tree(F, m + 1, r, !axis);
}

int main() {
    for (int it = 0; it < 1500; ++it) {
        int n0 = it % 3 ? 0 : (int)rnd(0, 40), ops = it % 50 ? 60 : 600;
        ll R = it % 5 ? rnd(0, 8) : 1000000000;
        vector<Point> a(n0);
        for (auto& q : a) q = {rnd(-R, R), rnd(-R, R), rnd(-9, 9)};
        KDForest F(a);
        for (int i = 0; i < ops; ++i) {
            if (rng() % 2) {
                Point q = {rnd(-R, R), rnd(-R, R), rnd(-9, 9)};
                a.push_back(q);
                F.insert(q.x, q.y, q.w);
                int covered = 0, last = 1 << 30;
                F.each_tree([&](int l, int r) {
                    assert(l == covered && r - l < last && ((r - l) & (r - l - 1)) == 0);
                    covered = r, last = r - l;
                    check_tree(F, l, r, 0);
                });
                assert(covered == (int)a.size());
            }
            ll x = rnd(-R - 1, R + 1), y = rnd(-R - 1, R + 1), best = -1, s = 0;
            ll X0 = rnd(-R - 1, R + 1), X1 = rnd(X0, R + 1), Y0 = rnd(-R - 1, R + 1), Y1 = rnd(Y0, R + 1);
            for (auto& q : a) {
                ll d = llabs(q.x - x) + llabs(q.y - y);
                if (best < 0 || d < best) best = d;
                if (X0 <= q.x && q.x <= X1 && Y0 <= q.y && q.y <= Y1) s += q.w;
            }
            assert(F.nearest(x, y) == best && F.sum(X0, X1, Y0, Y1) == s);
        }
    }
    for (int k = 0; k <= 20; ++k) {
        ll total = 0;
        for (int n = 1; n <= 1 << k; ++n) total += n & -n;
        assert(2 * total == (k + 2LL) << k);
    }
    const ll B = 2000000000000000000;
    KDForest F;
    F.insert(-B, -B, 1);
    assert(F.nearest(B, B) == 4 * B && F.sum(-B, B, -B, B) == 1);
    puts("kd-forest: all tests passed");
    return 0;
}
