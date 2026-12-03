// Stress test for sweep-line-events.cpp: count_hv_intersections against the O(h * v) definition (closed
// segments, so touching counts) on random small sets with many shared coordinates, and union_area against
// unit-cell counting on a small grid; plus fixed cases: the CSES samples, endpoints touching at equal x,
// a segment through the end of another, 2.5e9 crossings (overflow of int) and an area of 4e18.
#define main template_demo_main
#include "sweep-line-events.cpp"
#undef main

#include <cassert>
#include <random>
#include <set>

long long brute_hv(const vector<Seg> &s) {
    long long c = 0;
    for (const Seg &h : s)
        if (h.y1 == h.y2)
            for (const Seg &v : s)
                if (v.x1 == v.x2 && v.y1 != v.y2 && h.x1 <= v.x1 && v.x1 <= h.x2 && v.y1 <= h.y1 && h.y1 <= v.y2) ++c;
    return c;
}

long long brute_area(const vector<Rect> &r, int lo, int hi) {
    long long a = 0;
    for (int x = lo; x < hi; ++x)
        for (int y = lo; y < hi; ++y) {
            bool in = false;
            for (const Rect &q : r)
                if (q.x1 <= x && x + 1 <= q.x2 && q.y1 <= y && y + 1 <= q.y2) in = true;
            a += in;
        }
    return a;
}

int main() {
    mt19937_64 rng(1740);
    auto rnd = [&](long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); };

    assert(count_hv_intersections({{2, 3, 7, 3}, {3, 1, 3, 5}, {6, 2, 6, 6}}) == 2);
    assert(union_area({{1, 3, 4, 5}, {3, 1, 7, 4}, {5, 3, 8, 6}}) == 24);
    // touching at equal x: a vertical at the left end, at the right end, and an endpoint on a horizontal
    assert(count_hv_intersections({{0, 0, 5, 0}, {0, -1, 0, 1}, {5, 0, 5, 3}, {2, 0, 2, 4}}) == 3);
    // a vertical that ends exactly on the horizontal's y, and one that misses by 1
    assert(count_hv_intersections({{0, 5, 9, 5}, {3, 0, 3, 5}, {4, 6, 4, 9}}) == 1);
    // only vertical segments, only horizontal segments
    assert(count_hv_intersections({{0, 0, 0, 5}, {1, 0, 1, 5}}) == 0);
    assert(count_hv_intersections({{0, 0, 5, 0}, {0, 1, 5, 1}}) == 0);

    for (int t = 0; t < 20000; ++t) {
        int n = rnd(1, 12);
        long long r = t % 2 ? 3 : 8;
        vector<Seg> s;
        for (int i = 0; i < n; ++i) {
            long long a = rnd(-r, r), b = rnd(-r, r), c = rnd(-r, r);
            if (b == c) c = b + 1;
            if (b > c) swap(b, c);
            if (rnd(0, 1)) s.push_back({b, a, c, a});  // horizontal
            else s.push_back({a, b, a, c});            // vertical
        }
        assert(count_hv_intersections(s) == brute_hv(s));
    }
    for (int t = 0; t < 5000; ++t) {
        int n = rnd(1, 8);
        vector<Rect> r;
        for (int i = 0; i < n; ++i) {
            long long x1 = rnd(-6, 5), y1 = rnd(-6, 5);
            r.push_back({x1, y1, rnd(x1 + 1, 6), rnd(y1 + 1, 6)});
        }
        assert(union_area(r) == brute_area(r, -6, 6));
    }

    // 50 000 horizontals x 50 000 verticals, all crossing: 2.5e9 > 2^31 - 1
    {
        vector<Seg> s;
        for (int i = 0; i < 50000; ++i) s.push_back({-1000000, i, 1000000, i});
        for (int i = 0; i < 50000; ++i) s.push_back({i - 25000, -1, i - 25000, 50000});
        assert(count_hv_intersections(s) == 2500000000LL);
    }
    // area 4e18 at |c| = 1e9; identical rectangles count once
    {
        const long long B = 1000000000;
        assert(union_area({{-B, -B, B, B}, {-B, -B, B, B}, {0, 0, 1, 1}}) == 4 * B * B);
    }
    cout << "sweep-line-events: all tests passed\n";
    return 0;
}
