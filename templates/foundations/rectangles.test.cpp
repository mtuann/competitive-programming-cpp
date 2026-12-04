// Stress test: the rectangle helpers against painting unit cells on a small grid.
#define main template_demo_main
#include "rectangles.cpp"
#undef main

#include <cassert>
#include <random>
#include <vector>

static const int LO = -6, HI = 6, W = HI - LO;

// Paint the unit cells [x1, x2) x [y1, y2) of r into a W x W grid (nothing if r is empty).
static void paint(vector<int> &g, const Rect &r, int bit) {
    for (long long x = r.x1; x < r.x2; ++x)
        for (long long y = r.y1; y < r.y2; ++y) g[(x - LO) * W + (y - LO)] |= bit;
}

static long long cells(const vector<int> &g, int need, bool all) {
    long long c = 0;
    for (int v : g) c += all ? ((v & need) == need) : ((v & need) != 0);
    return c;
}

static Rect random_rect(mt19937_64 &rng, bool allow_empty) {
    auto coord = [&] { return (long long)LO + (long long)(rng() % (W + 1)); };
    long long x1 = coord(), x2 = coord(), y1 = coord(), y2 = coord();
    if (!allow_empty || rng() % 4) {
        if (x1 > x2) swap(x1, x2);
        if (y1 > y2) swap(y1, y2);
    }
    return {x1, y1, x2, y2};
}

int main() {
    mt19937_64 rng(2026);
    for (int it = 0; it < 30000; ++it) {
        Rect a = random_rect(rng, true), b = random_rect(rng, true), c = random_rect(rng, true);
        vector<int> g(W * W, 0);
        paint(g, a, 1), paint(g, b, 2), paint(g, c, 4);
        assert(area(a) == cells(g, 1, true));
        assert(area(intersect(a, b)) == cells(g, 3, true));
        assert(overlaps(a, b) == (cells(g, 3, true) > 0));
        assert(union_area(a, b) == cells(g, 3, false));
        assert(union_area(a, b, c) == cells(g, 7, false));
        assert(area(intersect(intersect(a, b), c)) == cells(g, 7, true));
        if (area(a) > 0 && area(b) > 0) {
            // bounding box: contains both, and each side touches one of them
            Rect box = bounding_box(a, b);
            assert(union_area(box, a) == area(box) && union_area(box, b) == area(box));
            assert(box.x1 == min(a.x1, b.x1) && box.x2 == max(a.x2, b.x2));
            assert(box.y1 == min(a.y1, b.y1) && box.y2 == max(a.y2, b.y2));
            // brute: smallest x-range covering every painted cell of a or b
            long long mnx = HI, mxx = LO, mny = HI, mxy = LO;
            for (int x = LO; x < HI; ++x)
                for (int y = LO; y < HI; ++y)
                    if (g[(x - LO) * W + (y - LO)] & 3) mnx = min<long long>(mnx, x), mxx = max<long long>(mxx, x + 1), mny = min<long long>(mny, y), mxy = max<long long>(mxy, y + 1);
            assert(box.x1 == mnx && box.x2 == mxx && box.y1 == mny && box.y2 == mxy);
        }
    }
    // touching rectangles share an edge but no area
    assert(!overlaps({0, 0, 2, 2}, {2, 0, 4, 2}) && union_area({0, 0, 2, 2}, {2, 0, 4, 2}) == 8);
    assert(!overlaps({0, 0, 2, 2}, {2, 2, 4, 4}));  // a shared corner
    // disjoint in x but overlapping in y: both raw differences negative/positive; the clamp matters
    assert(area(intersect({0, 0, 1, 5}, {3, 0, 4, 5})) == 0);
    assert(area(intersect({0, 0, 1, 1}, {3, 3, 4, 4})) == 0);  // both widths negative: product would be +4
    // the largest coordinates: (2e9)^2 = 4e18 fits in long long
    const long long B = 1000000000;
    assert(area({-B, -B, B, B}) == 4 * B * B);
    assert(union_area({-B, -B, B, B}, {-B, -B, B, B}, {-B, -B, B, B}) == 4 * B * B);
    return 0;
}
