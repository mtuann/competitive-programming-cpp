// Test generator for Codeforces 106E - Space Rescuers: 1 <= n <= 100 distinct points with integer coordinates
// in [-1e4, 1e4]. Prints n, then n lines "x y z".
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n <= 10, coordinates in [-r, r] with r <= 6 (ties, collinear and coplanar points)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one (all n <= 12: the brute
//          force enumerates subsets of at most 4 points)
//   max    n = 100; shape by seed % 4: 0 uniform in the full cube; 1 near a sphere of radius 1e4 (the ball is
//          held by many points); 2 a tight cluster plus two opposite far points; 3 points on one line
// Edge cases:
//   1. n = 1: the answer is the point itself, radius 0
//   2. n = 2 at opposite corners of the cube: the center is the midpoint, radius 1e4 * sqrt(3)
//   3. the sample (5 points, center at the origin, radius 5)
//   4. the 8 corners of the cube: center (0, 0, 0)
//   5. 7 collinear points in shuffled order: the ball is held by the two ends
//   6. an equilateral-like triangle with 6 points inside: the ball is held by 3 points on a circle
//   7. a regular-ish tetrahedron (4 points held by the ball) plus 5 inside
//   8. an obtuse triangle: the ball is held by the long side only (not the circumcircle)
//   9. 12 coplanar points (z = 7) on a 3 x 4 grid
//  10. two points at distance 1 near the corner (1e4, 1e4, 1e4): small radius far from the origin
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <random>
#include <set>
#include <string>
#include <tuple>
#include <vector>
using namespace std;

typedef tuple<long long, long long, long long> P;
mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
const long long L = 10000;

void print(vector<P> v) {
    shuffle(v.begin(), v.end(), rng);
    printf("%d\n", (int)v.size());
    for (auto& [x, y, z] : v) printf("%lld %lld %lld\n", x, y, z);
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed * 1000003ULL + 17);
    vector<P> v;
    set<P> seen;
    auto add = [&](long long x, long long y, long long z) {
        P p{x, y, z};
        if (seen.insert(p).second) v.push_back(p);
    };
    if (mode == "edge") {
        switch (seed) {
            case 1: add(rnd(-L, L), rnd(-L, L), rnd(-L, L)); break;
            case 2: add(-L, -L, -L), add(L, L, L); break;
            case 3: add(5, 0, 0), add(-5, 0, 0), add(0, 3, 4), add(4, -3, 0), add(2, 2, -2); break;
            case 4:
                for (int m = 0; m < 8; ++m) add(m & 1 ? L : -L, m & 2 ? L : -L, m & 4 ? L : -L);
                break;
            case 5:
                for (int i = 0; i < 7; ++i) add(3 * i - 9, 2 * i - 6, -i + 3);
                break;
            case 6:
                add(-1000, 0, 0), add(1000, 0, 0), add(0, 1732, 0);
                for (int i = 0; i < 6; ++i) add(rnd(-200, 200), rnd(300, 700), rnd(-100, 100));
                break;
            case 7:
                add(1000, 1000, 1000), add(1000, -1000, -1000), add(-1000, 1000, -1000), add(-1000, -1000, 1000);
                for (int i = 0; i < 5; ++i) add(rnd(-300, 300), rnd(-300, 300), rnd(-300, 300));
                break;
            case 8: add(-5000, 0, 0), add(5000, 0, 0), add(0, 300, 0); break;
            case 9:
                for (int i = 0; i < 3; ++i)
                    for (int j = 0; j < 4; ++j) add(100 * i, 70 * j, 7);
                break;
            case 10: add(L, L, L), add(L - 1, L, L); break;
            default: return 3;
        }
    } else if (mode == "max") {
        int shape = seed % 4;
        while ((int)v.size() < 100) {
            if (shape == 0) add(rnd(-L, L), rnd(-L, L), rnd(-L, L));
            else if (shape == 1) {
                double a = (double)(rng() % 1000000) / 1e6 * 6.283185307, b = (double)(rng() % 1000000) / 1e6 * 2 - 1;
                double s = sqrt(1 - b * b);
                add(llround(9999 * s * cos(a)), llround(9999 * s * sin(a)), llround(9999 * b));
            } else if (shape == 2) {
                if (v.empty()) add(-L, rnd(-L, L), rnd(-L, L)), add(L, rnd(-L, L), rnd(-L, L));
                add(rnd(-50, 50), rnd(-50, 50), rnd(-50, 50));
            } else {
                long long t = rnd(-3333, 3333);
                add(3 * t, -2 * t, t);
            }
        }
    } else {
        int n = rnd(1, 10), r = rnd(1, 6);
        int kind = rnd(0, 3);
        while ((int)v.size() < n) {
            long long x = rnd(-r, r), y = rnd(-r, r), z = rnd(-r, r);
            if (kind == 1) z = 0;            // coplanar
            if (kind == 2) y = 2 * x, z = -x;  // collinear (may give fewer distinct points)
            add(x, y, z);
            if (kind == 2 && (int)v.size() >= 2 * r + 1) break;
            if (kind == 1 && (int)v.size() >= (2 * r + 1) * (2 * r + 1)) break;  // r = 1: only 9 points in the plane
        }
    }
    print(v);
    return 0;
}
