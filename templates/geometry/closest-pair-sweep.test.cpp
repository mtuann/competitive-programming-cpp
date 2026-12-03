// Stress test for closest-pair-sweep.cpp: closest_pair (sweep) and closest_pair_dc (divide and conquer)
// against the O(n^2) definition on random small sets (duplicates, equal x, equal y, tiny grids), plus
// fixed cases: n = 2, all points equal, a vertical line, the corners of [-1e9, 1e9]^2 (answer 4e18 and
// 8e18), isqrt at perfect squares and their neighbours, a 60 x 60 grid, and 1e5 copies of one point
// (time: the sweep must stop at best = 0).
#define main template_demo_main
#include "closest-pair-sweep.cpp"
#undef main

#include <cassert>
#include <random>

long long brute(const vector<Point> &p) {
    long long b = LLONG_MAX;
    for (size_t i = 0; i < p.size(); ++i)
        for (size_t j = i + 1; j < p.size(); ++j) b = min(b, dist2(p[i], p[j]));
    return b;
}

void check(const vector<Point> &p) {
    long long want = brute(p);
    ClosestPair r = closest_pair(p);
    assert(r.d2 == want);
    assert(r.i != r.j && 0 <= r.i && r.i < (int)p.size() && 0 <= r.j && r.j < (int)p.size());
    assert(dist2(p[r.i], p[r.j]) == want);
    assert(closest_pair_dc(p) == want);
}

int main() {
    mt19937_64 rng(2194);
    auto rnd = [&](long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); };

    // isqrt is exact around perfect squares, up to 8e18
    for (long long r : {0LL, 1LL, 2LL, 3LL, 1000000000LL, 2000000000LL, 2828427124LL}) {
        long long s = r * r;
        assert(isqrt(s) == r);
        if (s > 0) assert(isqrt(s - 1) == r - 1);
        if (r > 1) assert(isqrt(s + 1) == r);
    }
    assert(isqrt(8000000000000000000LL) == 2828427124LL);
    for (int t = 0; t < 200000; ++t) {
        long long v = rnd(0, 8000000000000000000LL);
        long long r = isqrt(v);
        assert((__int128)r * r <= v && (__int128)(r + 1) * (r + 1) > v);
    }

    const long long B = 1000000000;
    check({{0, 0}, {0, 0}});
    check({{-B, -B}, {B, B}});            // 8e18
    check({{-B, -B}, {B, -B}, {-B, B}, {B, B}});  // 4e18
    check({{5, 5}, {5, 5}, {5, 5}, {5, 5}, {5, 5}});
    check({{0, 0}, {0, 3}, {0, 7}, {0, 8}, {0, 20}});  // one vertical line
    check({{0, 0}, {3, 0}, {7, 0}, {8, 0}, {20, 0}});  // one horizontal line

    for (int t = 0; t < 30000; ++t) {
        int n = rnd(2, 12);
        long long r = t % 3 == 0 ? 2 : t % 3 == 1 ? 6 : 1000;
        vector<Point> p(n);
        for (auto &q : p) q = {rnd(-r, r), rnd(-r, r)};
        if (t % 7 == 0)
            for (auto &q : p) q.x = 3;  // all on one vertical line
        check(p);
    }
    for (int t = 0; t < 300; ++t) {
        int n = rnd(50, 400);
        vector<Point> p(n);
        for (auto &q : p) q = {rnd(-B, B), rnd(-B, B)};
        check(p);
    }

    // A 60 x 60 grid: many equal x and equal y, best = 1.
    {
        vector<Point> p;
        for (int x = 0; x < 60; ++x)
            for (int y = 0; y < 60; ++y) p.push_back({x * 1LL, y * 1LL});
        assert(closest_pair(p).d2 == 1);
    }
    // 100 000 copies of one point: without the stop at best = 0 every point rescans all copies (quadratic).
    {
        vector<Point> p(100000, Point{7, -7});
        p.push_back({0, 0});
        assert(closest_pair(p).d2 == 0 && closest_pair_dc(p) == 0);
    }
    cout << "closest-pair-sweep: all tests passed\n";
    return 0;
}
