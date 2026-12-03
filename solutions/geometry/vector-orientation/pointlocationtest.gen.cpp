// Test generator for CSES 2189 Point Location Test (t <= 1e5, -1e9 <= x, y <= 1e9, p1 != p2).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints t, then t lines "x1 y1 x2 y2 x3 y3".
//   small  t <= 8, coordinates in -5..5 (one query in three made collinear on purpose)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    t = 1e5; shape by seed % 3: 0 random in -1e9..1e9; 1 near-collinear (cross in {-1, 0, 1}, products
//          near 4e18); 2 corners of the box (|cross| up to 4e18)
// Edge cases:
//   1. the sample (LEFT, RIGHT, TOUCH)
//   2. p3 = p1 and p3 = p2 (TOUCH)
//   3. p3 collinear beyond p2 and behind p1 (TOUCH: the line, not the segment)
//   4. a vertical and a horizontal line, both directions (LEFT / RIGHT swap with the direction)
//   5. the largest cross: corners of the box, +4e18 and -4e18
//   6. int overflow: p1 = (-1e9, 0), p2 = (1e9, 0), p3 = (0, +-1e9): the difference 2e9 still fits int, the
//      product 2e18 does not
//   7. the double trap: exact cross +1 and -1 where double arithmetic gives 0
//   8. near-collinear huge points, cross 0 exactly (collinear lattice points far apart)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
struct Q { long long x1, y1, x2, y2, x3, y3; };
const long long G = 1000000000;

void print(const vector<Q> &q) {
    cout << q.size() << '\n';
    for (auto &e : q) cout << e.x1 << ' ' << e.y1 << ' ' << e.x2 << ' ' << e.y2 << ' ' << e.x3 << ' ' << e.y3 << '\n';
}

bool edge(int k) {
    switch (k) {
        case 1: print({{1, 1, 5, 3, 2, 3}, {1, 1, 5, 3, 4, 1}, {1, 1, 5, 3, 3, 2}}); return true;
        case 2: print({{1, 1, 5, 3, 1, 1}, {1, 1, 5, 3, 5, 3}}); return true;
        case 3: print({{1, 1, 5, 3, 9, 5}, {1, 1, 5, 3, -3, -1}, {1, 1, 5, 3, 7, 4}}); return true;
        case 4: print({{0, 0, 0, 5, -1, 2}, {0, 5, 0, 0, -1, 2}, {0, 0, 5, 0, 2, 1}, {5, 0, 0, 0, 2, 1}}); return true;
        case 5: print({{-G, -G, G, -G, G, G}, {-G, -G, -G, G, G, G}}); return true;
        case 6: print({{-G, 0, G, 0, 0, G}, {-G, 0, G, 0, 0, -G}}); return true;
        case 7: print({{-G, -G, 999999999, 999999998, G, 999999999}, {-G, -G, 999999999, 999999998, 999999998, 999999997}});
            return true;
        case 8: print({{-G, -G, G, G, 999999999, 999999999}, {-G, G, G, -G, 0, 0}, {-999999999, -G, 999999999, G, 0, 0}});
            return true;
    }
    return false;
}

// a random point on the line through p, p + d (gcd-reduced direction) plus an offset of cross -1, 0 or +1
Q near(long long R) {
    for (;;) {
        long long x1 = rnd(-R, R), y1 = rnd(-R, R), x2 = rnd(-R, R), y2 = rnd(-R, R);
        if (x1 == x2 && y1 == y2) continue;
        long long k = rnd(-3, 3), dx = x2 - x1, dy = y2 - y1;
        long long x3 = x1 + k * dx, y3 = y1 + k * dy;
        if (llabs(x3) > R || llabs(y3) > R) { x3 = x2; y3 = y2; }
        // shift by a unit lattice step: changes cross by -dy or dx, so only use it when that is +-1
        if (llabs(dx) == 1 && rnd(0, 1)) y3 += rnd(-1, 1);
        if (llabs(y3) > R) y3 = y2;
        return {x1, y1, x2, y2, x3, y3};
    }
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<Q> q;
    if (mode == "max") {
        int t = 100000;
        for (int i = 0; i < t; ++i) {
            if (seed % 3 == 0) {
                Q e{rnd(-G, G), rnd(-G, G), rnd(-G, G), rnd(-G, G), rnd(-G, G), rnd(-G, G)};
                if (e.x1 == e.x2 && e.y1 == e.y2) e.x2 = e.x1 == G ? e.x1 - 1 : e.x1 + 1;
                q.push_back(e);
            } else if (seed % 3 == 1) {
                // u = p2 - p1 = (m + 1, m) with m = 2e9 - 2 - j (coprime); p3 = p1 + (m + 2, m + 1) gives cross +1,
                // p1 + (m, m - 1) gives -1, p2 gives 0; every product is near 4e18
                long long j = rnd(0, 1000000), s = rnd(-1, 1);
                if (s > 0) q.push_back({-G, -G, G - 1 - j, G - 2 - j, G - j, G - 1 - j});
                else if (s < 0) q.push_back({-G, -G, G - 1 - j, G - 2 - j, G - 2 - j, G - 3 - j});
                else q.push_back({-G, -G, G - 1 - j, G - 2 - j, G - 1 - j, G - 2 - j});
            } else {
                long long c[2] = {-G, G};
                q.push_back({c[rng() % 2], c[rng() % 2], c[rng() % 2], c[rng() % 2], c[rng() % 2], c[rng() % 2]});
                if (q.back().x1 == q.back().x2 && q.back().y1 == q.back().y2) q.back().x2 = -q.back().x1;
            }
        }
    } else {
        int t = (int)rnd(1, 8);
        for (int i = 0; i < t; ++i) {
            if (rnd(0, 2) == 0) { q.push_back(near(5)); continue; }
            Q e{rnd(-5, 5), rnd(-5, 5), rnd(-5, 5), rnd(-5, 5), rnd(-5, 5), rnd(-5, 5)};
            if (e.x1 == e.x2 && e.y1 == e.y2) e.x2 = e.x1 == 5 ? 4 : e.x1 + 1;
            q.push_back(e);
        }
    }
    print(q);
}
