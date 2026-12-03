// Test generator for TFIELD (VOI 2015, Ruộng bậc thang): m nested convex polygons, each the outer
// boundary of one terrace with a colour; recolour at most k terraces, maximise one colour's area.
// Limits (official statement): 1 <= k <= m, m, n_i <= 1000, |coordinates| <= 1e9, colours in 1..m,
// vertices counter-clockwise. The generator also emits clockwise orders (the solution takes |area|).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "m k", then per polygon "n c" and
// n lines "x y".
//   small  m <= 8 nested rectangles [-x1, x2] x [-y1, y2] (every extent grows by 1..3), some with
//          the top-right corner cut (odd doubled area, answer ends in .5), sometimes a unit
//          triangle inside; random vertex order (clockwise or not, any start), shuffled polygon
//          order, at most 3 colours, k in 1..m
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    m = 1000; shape by seed % 3: 0 polygons with 1000 vertices each on circles of radius
//          1e6 .. 1e9, random colours and k; 1 rectangles up to 1e9 with cut corners, two
//          alternating colours, k = 500; 2 one colour with a few others, k = 1
// Edge cases:
//   1. m = 1, k = 1, the unit triangle: answer 0.5
//   2. m = 1, k = 1, one square
//   3. k = 1, every colour different: the answer is the largest pair of adjacent rings
//   4. k = m: everything can be recoloured, the answer is the outer polygon
//   5. k = 1, one colour everywhere: the answer is the outer polygon
//   6. coordinates at +-1e9: doubled areas near 8e18 (64-bit sums sit at the edge)
//   7. largest polygon listed first, clockwise vertices, shuffled order
//   8. a huge ring of another colour between rings of colours 3 and 1, k = 1
//   9. colour id m in use (colours 5 5 1 5 5, m = 5), k = 1
//  10. alternating colours with cut corners (odd areas), k = 1
//  11. colours 1 1 2 2 2 1 1, k = 2: the best window may recolour either colour
#include <algorithm>
#include <cmath>
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

typedef vector<pair<long long, long long>> Poly;
mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

// Rectangle [-x1, x2] x [-y1, y2], counter-clockwise; cut = drop the corner (x2, y2) by one unit.
Poly rect(long long x1, long long x2, long long y1, long long y2, bool cut) {
    Poly p = {{-x1, -y1}, {x2, -y1}};
    if (cut) p.push_back({x2, y2 - 1}), p.push_back({x2 - 1, y2});
    else p.push_back({x2, y2});
    p.push_back({-x1, y2});
    return p;
}
Poly square(long long a) { return rect(a, a, a, a, false); }
Poly unitTriangle() { return {{0, 0}, {1, 0}, {0, 1}}; }

struct Field {
    int k;
    vector<Poly> polys;
    vector<int> colours;
};

void print(const Field &f, bool shuffleOrder, bool randomOrientation) {
    int m = f.polys.size();
    vector<int> order(m);
    for (int i = 0; i < m; ++i) order[i] = i;
    if (shuffleOrder) shuffle(order.begin(), order.end(), rng);
    string out = to_string(m) + ' ' + to_string(f.k) + '\n';
    for (int i : order) {
        Poly p = f.polys[i];
        if (randomOrientation) {
            if (rng() % 2) reverse(p.begin(), p.end());
            rotate(p.begin(), p.begin() + rng() % p.size(), p.end());
        }
        out += to_string(p.size()) + ' ' + to_string(f.colours[i]) + '\n';
        for (auto &[x, y] : p) out += to_string(x) + ' ' + to_string(y) + '\n';
    }
    cout << out;
}

// Nested rectangles, extents growing by 1..step, the first polygon optionally the unit triangle.
Field rectangles(int m, long long step, bool triangle, int cutPercent) {
    Field f;
    long long x1 = 1, x2 = 1, y1 = 1, y2 = 1;
    for (int i = 0; i < m; ++i) {
        if (i == 0 && triangle) {
            f.polys.push_back(unitTriangle());
            continue;
        }
        x1 += rnd(1, step), x2 += rnd(1, step), y1 += rnd(1, step), y2 += rnd(1, step);
        f.polys.push_back(rect(x1, x2, y1, y2, rnd(1, 100) <= cutPercent));
    }
    return f;
}

bool edge(int c) {
    const long long B = 1000000000;
    Field f;
    switch (c) {
        case 1: f = {1, {unitTriangle()}, {1}}; break;
        case 2: f = {1, {square(1)}, {1}}; break;
        case 3: f = {1, {square(1), square(2), square(4), square(5)}, {1, 2, 3, 4}}; break;
        case 4: f = {4, {unitTriangle(), square(2), square(3), rect(4, 5, 4, 5, true)}, {2, 1, 3, 2}}; break;
        case 5: f = {1, {square(1), square(2), square(3), square(4)}, {3, 3, 3, 3}}; break;
        case 6: f = {1, {square(B - 2), square(B - 1), square(B)}, {1, 1, 1}}; break;
        case 7: {
            f = {1, {square(1), rect(2, 3, 2, 3, true), square(4), square(6)}, {1, 2, 1, 1}};
            Field g = f;
            reverse(g.polys.begin(), g.polys.end());
            reverse(g.colours.begin(), g.colours.end());
            for (auto &p : g.polys) reverse(p.begin(), p.end());
            print(g, false, false);
            return true;
        }
        case 8: f = {1, {square(1), square(3), square(100), square(101)}, {3, 1, 2, 1}}; break;
        case 9: f = {1, {square(1), square(2), square(3), square(5), square(6)}, {5, 5, 1, 5, 5}}; break;
        case 10:
            f = {1, {rect(1, 2, 1, 2, true), rect(2, 3, 2, 3, true), rect(4, 4, 3, 5, true), rect(5, 6, 4, 6, true), rect(6, 8, 5, 7, true), rect(9, 9, 9, 9, true)},
                 {1, 2, 1, 2, 1, 2}};
            break;
        case 11: f = {2, {square(1), square(2), square(3), square(4), square(5), square(6), square(7)}, {1, 1, 2, 2, 2, 1, 1}}; break;
        default: return false;
    }
    print(f, false, false);
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    Field f;
    if (mode == "max") {
        const int M = 1000;
        int shape = seed % 3;
        if (shape == 0) {
            // circle of radius r rounded to integers: still strictly convex and nested, because
            // radii differ by 1e6 while a vertex is at most ~5e3 inside its circle
            const double PI = acos(-1.0);
            for (int i = 0; i < M; ++i) {
                double r = 1e6 * (i + 1);
                Poly p;
                for (int j = 0; j < 1000; ++j)
                    p.push_back({llround(r * cos(2 * PI * j / 1000)), llround(r * sin(2 * PI * j / 1000))});
                f.polys.push_back(p);
                f.colours.push_back(rnd(1, 20));
            }
            f.k = rnd(1, M);
        } else if (shape == 1) {
            f = rectangles(M, 999999, false, 50);
            for (int i = 0; i < M; ++i) f.colours.push_back(1 + i % 2);
            f.k = 500;
        } else {
            f = rectangles(M, 999999, true, 30);
            for (int i = 0; i < M; ++i) f.colours.push_back(rnd(1, 100) <= 3 ? rnd(2, M) : 1);
            f.k = 1;
        }
        print(f, true, true);
        return 0;
    }
    int m = rnd(1, 8);
    f = rectangles(m, 3, rnd(0, 3) == 0, 40);
    int colours = min<long long>(m, rnd(1, 3));
    for (int i = 0; i < m; ++i) f.colours.push_back(rnd(1, colours));
    f.k = rnd(1, m);
    print(f, true, true);
    return 0;
}
