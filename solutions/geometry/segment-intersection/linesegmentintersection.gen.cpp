// Test generator for CSES 2190 Line Segment Intersection (1 <= t <= 1e5, -1e9 <= x, y <= 1e9,
// each segment has two different endpoints).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints t, then t lines "x1 y1 x2 y2 x3 y3 x4 y4".
//   small  t <= 8, coordinates in -4..4; each test is random, collinear (both segments on one line), or touching
//          (an endpoint of cd placed on ab), so the degenerate branches are hit often
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    t = 1e5, coordinates up to 1e9; shape by seed % 3: 0 random; 1 near-collinear (c next to the end of a
//          long line ab: cross = -1, 0 or 1 with products near 4e18); 2 collinear on long lines (overlap, touch, gap)
// Edge cases (each prints one or a few tests):
//   1. proper crossing X, and a crossing at a lattice point
//   2. touching at a shared endpoint (L shape), both orders of the endpoints
//   3. T-touch: an endpoint of cd in the interior of ab, and the mirror case
//   4. collinear and disjoint (a gap of 1), horizontal and diagonal
//   5. collinear, touching at exactly one endpoint
//   6. collinear, partial overlap
//   7. collinear, one segment inside the other
//   8. identical segments, and the same segment reversed
//   9. parallel, not collinear (both orientations equal and non-zero)
//  10. vertical collinear: gap, touch, overlap (the box test along y)
//  11. same side, no touch: c and d strictly left of ab
//  12. coordinates +-1e9: a full crossing of the square's diagonals, and c just right of a long line
//      (cross = -1 with products near 4e18: a double-based cross calls it collinear and answers YES)
//  13. cd meets the line ab beyond b (c, d on opposite sides of ab, but a, b on one side of cd), both orders
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
struct T { long long v[8]; };

void print(const vector<T> &ts) {
    cout << ts.size() << '\n';
    for (const T &t : ts) {
        for (int i = 0; i < 8; ++i) cout << t.v[i] << (i == 7 ? '\n' : ' ');
    }
}

bool edge(int k) {
    const long long G = 1000000000;
    switch (k) {
        case 1: print({{{0, 0, 4, 4, 0, 4, 4, 0}}, {{1, 1, 5, 3, 2, 3, 4, 1}}}); return true;
        case 2: print({{{0, 0, 4, 0, 4, 0, 7, 3}}, {{4, 0, 0, 0, 7, 3, 4, 0}}}); return true;
        case 3: print({{{0, 0, 6, 0, 3, 0, 3, 5}}, {{3, 5, 3, 0, 0, 0, 6, 0}}}); return true;
        case 4: print({{{0, 0, 2, 0, 3, 0, 8, 0}}, {{0, 0, 2, 2, 3, 3, 5, 5}}}); return true;
        case 5: print({{{0, 0, 2, 0, 2, 0, 8, 0}}, {{3, 3, 0, 0, 5, 5, 3, 3}}}); return true;
        case 6: print({{{0, 0, 5, 0, 3, 0, 8, 0}}, {{1, 1, 5, 3, 3, 2, 7, 4}}}); return true;
        case 7: print({{{0, 0, 5, 0, 2, 0, 4, 0}}, {{2, 2, 3, 3, -1, -1, 6, 6}}}); return true;
        case 8: print({{{1, 2, 3, 4, 1, 2, 3, 4}}, {{1, 2, 3, 4, 3, 4, 1, 2}}}); return true;
        case 9: print({{{0, 0, 4, 2, 0, 1, 4, 3}}, {{0, 0, 3, 0, 0, 1, 3, 1}}}); return true;
        case 10: print({{{0, 0, 0, 2, 0, 3, 0, 5}}, {{0, 0, 0, 2, 0, 2, 0, 5}}, {{0, 0, 0, 4, 0, 1, 0, 9}}}); return true;
        case 11: print({{{0, 0, 4, 0, 1, 1, 3, 2}}, {{0, 0, 4, 0, 5, 0, 5, 1}}}); return true;
        case 12: print({{{-G, -G, G, G, -G, G, G, -G}}, {{-G, -G, G, G - 1, G - 1, G - 2, G, -G}}}); return true;
        case 13: print({{{0, 0, 1, 0, 3, 1, 3, -1}}, {{3, 1, 3, -1, 0, 0, 1, 0}}}); return true;
    }
    return false;
}

T random_test(long long lim) {
    T t;
    do {
        for (int i = 0; i < 8; ++i) t.v[i] = rnd(-lim, lim);
    } while ((t.v[0] == t.v[2] && t.v[1] == t.v[3]) || (t.v[4] == t.v[6] && t.v[5] == t.v[7]));
    return t;
}

// four points p + k * dir on one line, k in [-kmax, kmax], segments non-degenerate
T collinear_test(long long lim, long long kmax, long long dmax) {
    for (;;) {
        long long px = rnd(-lim, lim), py = rnd(-lim, lim), dx = rnd(-dmax, dmax), dy = rnd(-dmax, dmax);
        if (dx == 0 && dy == 0) continue;
        long long k[4];
        for (long long &x : k) x = rnd(-kmax, kmax);
        if (k[0] == k[1] || k[2] == k[3]) continue;
        T t;
        bool ok = true;
        for (int i = 0; i < 4; ++i) {
            t.v[2 * i] = px + k[i] * dx;
            t.v[2 * i + 1] = py + k[i] * dy;
            if (llabs(t.v[2 * i]) > lim || llabs(t.v[2 * i + 1]) > lim) ok = false;
        }
        if (ok) return t;
    }
}

// cd starts on segment ab (a lattice point of it), the other end is random
T touching_test(long long lim) {
    for (;;) {
        T t = random_test(lim);
        long long dx = t.v[2] - t.v[0], dy = t.v[3] - t.v[1];
        long long g = 1;
        for (long long x = max(llabs(dx), llabs(dy)); x >= 1; --x)
            if (dx % x == 0 && dy % x == 0) { g = x; break; }
        long long k = rnd(0, g);
        t.v[4] = t.v[0] + dx / g * k;
        t.v[5] = t.v[1] + dy / g * k;
        if (t.v[4] == t.v[6] && t.v[5] == t.v[7]) continue;
        if (rng() % 2) swap(t.v[4], t.v[6]), swap(t.v[5], t.v[7]);
        return t;
    }
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<T> ts;
    if (mode == "max") {
        const long long G = 1000000000;
        int shape = seed % 3;
        for (int i = 0; i < 100000; ++i) {
            if (shape == 0) ts.push_back(random_test(G));
            else if (shape == 1) {
                // b - a = (q, q - 1) and c = b - (m, m): cross(b - a, c - a) = -m in {-1, 0, 1} with products ~4e18
                long long ax = rnd(-G, -G + 1000), ay = rnd(-G, -G + 1000), q = rnd(G, 2 * G - 1000);
                long long bx = ax + q, by = ay + q - 1, m = rnd(-1, 1);
                long long cx = bx - m, cy = by - m;
                long long dx = rnd(-G, G), dy = rnd(-G, G);
                if (dx == cx && dy == cy) dx = cx == G ? cx - 1 : cx + 1;
                if (rng() % 2) swap(ax, bx), swap(ay, by);
                ts.push_back({{ax, ay, bx, by, cx, cy, dx, dy}});
            } else ts.push_back(collinear_test(G, 1000, G / 2000));
        }
    } else {
        int t = (int)rnd(1, 8);
        for (int i = 0; i < t; ++i) {
            int kind = (int)rnd(0, 2);
            ts.push_back(kind == 0 ? random_test(4) : kind == 1 ? collinear_test(4, 4, 2) : touching_test(4));
        }
    }
    print(ts);
    return 0;
}
