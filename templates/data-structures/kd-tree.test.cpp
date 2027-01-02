// Stress test for kd-tree.cpp:
//  1. sum, nearest, farthest, k_nearest against brute force (small grids with many ties and duplicates, both metrics);
//  2. the structure: children on the right side of the median, boxes and sums exact;
//  3. the O(sqrt n) theorem of the page: the number of undecided nodes of a rectangle query is at most
//     2 V(h) + 2 H(h) with V(h) = sum 2^floor(t/2), H(h) = sum 2^ceil(t/2), t = 0..h, h = floor(log2 n);
//  4. the largest coordinates: |x|, |y| = 1e9 (Euclid2) and 2e18 (Manhattan).
#define main template_demo_main
#include "kd-tree.cpp"
#undef main

#include <cassert>
#include <cstdio>
#include <random>

mt19937_64 rng(20270101);
ll rnd(ll lo, ll hi) { return lo + (ll)(rng() % (unsigned long long)(hi - lo + 1)); }

template <class M>
void check_structure(const KDTree<M>& T, int l, int r, int axis) {
    if (l >= r) return;
    int m = (l + r) / 2;
    ll x0 = T.p[l].x, x1 = x0, y0 = T.p[l].y, y1 = y0, s = 0;
    if (T.wider) {
        for (int i = l; i < r; ++i) x0 = min(x0, T.p[i].x), x1 = max(x1, T.p[i].x), y0 = min(y0, T.p[i].y), y1 = max(y1, T.p[i].y);
        axis = y1 - y0 > x1 - x0;
    }
    for (int i = l; i < r; ++i) {
        ll a = axis ? T.p[i].y : T.p[i].x, b = axis ? T.p[m].y : T.p[m].x;
        assert(i < m ? a <= b : a >= b);
        x0 = min(x0, T.p[i].x), x1 = max(x1, T.p[i].x), y0 = min(y0, T.p[i].y), y1 = max(y1, T.p[i].y), s += T.p[i].w;
    }
    const auto& b = T.t[m];
    assert(b.x0 == x0 && b.x1 == x1 && b.y0 == y0 && b.y1 == y1 && b.sum == s);
    check_structure(T, l, m, !axis);
    check_structure(T, m + 1, r, !axis);
}

template <class M>
int undecided(const KDTree<M>& T, int l, int r, ll X0, ll X1, ll Y0, ll Y1) {
    if (l >= r) return 0;
    int m = (l + r) / 2;
    const auto& b = T.t[m];
    if (b.x1 < X0 || X1 < b.x0 || b.y1 < Y0 || Y1 < b.y0) return 0;
    if (X0 <= b.x0 && b.x1 <= X1 && Y0 <= b.y0 && b.y1 <= Y1) return 0;
    return 1 + undecided(T, l, m, X0, X1, Y0, Y1) + undecided(T, m + 1, r, X0, X1, Y0, Y1);
}

template <class M>
void round_trip(int n, ll R, int queries) {
    vector<Point> a(n);
    for (int i = 0; i < n; ++i) a[i] = {rnd(-R, R), rnd(-R, R), rnd(-5, 5), i};
    KDTree<M> T(a, rng() % 2);
    check_structure(T, 0, n, 0);
    while (queries--) {
        ll x = rnd(-R - 2, R + 2), y = rnd(-R - 2, R + 2);
        int skip = rng() % 2 ? -1 : (int)rnd(0, max(0, n - 1));
        ll lo = -1, hi = -1;
        vector<pair<ll, int>> all;
        for (auto& q : a) {
            ll d = M::of(llabs(q.x - x), llabs(q.y - y));
            all.push_back({d, q.id});
            if (q.id == skip) continue;
            if (lo < 0 || d < lo) lo = d;
            hi = max(hi, d);
        }
        auto near = T.nearest(x, y, skip), far = T.farthest(x, y, skip);
        assert(near.first == lo && far.first == hi);
        for (auto& r : {near, far}) {
            if (r.second < 0) { assert(lo == -1); continue; }
            assert(r.second != skip && T.dist(a[r.second], x, y) == r.first);
        }
        sort(all.begin(), all.end());
        int k = rnd(0, n + 1);
        all.resize(min<size_t>(all.size(), k));
        assert(T.k_nearest(x, y, k) == all);
        ll X0 = rnd(-R - 1, R + 1), X1 = rnd(X0, R + 1), Y0 = rnd(-R - 1, R + 1), Y1 = rnd(Y0, R + 1), s = 0;
        for (auto& q : a) if (X0 <= q.x && q.x <= X1 && Y0 <= q.y && q.y <= Y1) s += q.w;
        assert(T.sum(X0, X1, Y0, Y1) == s);
    }
}

int main() {
    for (int it = 0; it < 4000; ++it) {
        int n = rnd(0, 14);
        ll R = rnd(0, 6);
        round_trip<Manhattan>(n, R, 10);
        round_trip<Euclid2>(n, R, 10);
    }
    for (int it = 0; it < 40; ++it) round_trip<Euclid2>(rnd(100, 600), it % 2 ? 1000000000 : 20, 20), round_trip<Manhattan>(rnd(100, 600), 1000, 20);
    // 3. the crossing bound, on several shapes
    for (int n : {1, 2, 3, 7, 8, 100, 1023, 1024, 4095, 4096, 20000})
        for (int shape = 0; shape < 5; ++shape) {
            vector<Point> a(n);
            for (int i = 0; i < n; ++i) {
                ll x = rnd(0, 1000000), y = rnd(0, 1000000);
                if (shape == 1) x = rnd(0, 3), y = rnd(0, 3);
                if (shape == 2) x = i, y = i + (i % 2 ? 1 : -1);
                if (shape == 3) x = i % 2 * 10000, y = 10000LL * i;
                if (shape == 4) x = i % 141, y = i / 141;
                a[i] = {x, y, 1, i};
            }
            KDTree<Manhattan> T(a);
            int h = 0;
            while ((2 << h) <= n) ++h;
            ll V = 0, H = 0;
            for (int t = 0; t <= h; ++t) V += 1LL << (t / 2), H += 1LL << ((t + 1) / 2);
            assert(V * V <= 9LL * n && H * H <= 18LL * n);                                // V <= 3 sqrt n, H <= 4.25 sqrt n
            for (int q = 0; q < 300; ++q) {
                const Point &u = a[rng() % n], &v = a[rng() % n];
                ll X0 = min(u.x, v.x), X1 = max(u.x, v.x), Y0 = min(u.y, v.y), Y1 = max(u.y, v.y);
                if (q % 3 == 1) Y0 = -4e18, Y1 = 4e18;
                if (q % 3 == 2) X0 = -4e18, X1 = 4e18;
                ll c = undecided(T, 0, n, X0, X1, Y0, Y1);
                assert(c <= (q % 3 == 1 ? 2 * V : q % 3 == 2 ? 2 * H : 2 * V + 2 * H));
            }
        }
    // 4. extreme coordinates
    const ll E = 1000000000, B = 2000000000000000000;
    KDTree<Euclid2> e({{-E, -E, 1, 0}, {E, E, 1, 1}});
    assert(e.farthest(-E, -E).first == 8 * E * E && e.nearest(-E, -E, 0) == make_pair(8 * E * E, 1));
    KDTree<Manhattan> b({{-B, -B, 1, 0}, {B, B, 1, 1}});
    assert(b.farthest(-B, -B) == make_pair(4 * B, 1) && b.nearest(B, B, 1) == make_pair(4 * B, 0));
    puts("kd-tree: all tests passed");
    return 0;
}
