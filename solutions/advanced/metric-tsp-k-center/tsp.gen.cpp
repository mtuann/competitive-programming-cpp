// Test generator for Kattis Travelling Salesperson 2D: 1 <= N <= 1000, real coordinates with |x|, |y| <= 1e6.
// Prints N, then N lines "x y" (4 decimals, like the sample).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  N <= 10, integer-valued coordinates in [-r, r] with r <= 5 (duplicates, collinear points, ties)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one (all N <= 12: the brute
//          force is Held-Karp)
//   max    N = 1000; shape by seed % 4: 0 uniform in the full box; 1 ten tight clusters far apart; 2 points on a
//          circle of radius 1e6 in random order; 3 a 30 x 30 grid plus 100 duplicates
// Edge cases:
//   1. N = 1: the tour is "0"
//   2. N = 2
//   3. the official sample (10 points)
//   4. 6 copies of one point: every tour has length 0
//   5. 8 collinear points in shuffled order: OPT = twice the span
//   6. 12 points on a circle in shuffled order: OPT is the polygon
//   7. 11 points in a tight cluster and one far point (the far point costs twice its distance in any tour)
//   8. a 3 x 4 grid with step 1 (many optimal tours)
//   9. the four corners of the box (+-1e6) and 4 points with decimals near the center
//  10. points on two parallel lines (a zigzag is far from optimal)
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <utility>
#include <vector>
using namespace std;

using P = pair<double, double>;
mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
double rndr(double lo, double hi) { return lo + (hi - lo) * (double)(rng() >> 11) / 9007199254740992.0; }
const double L = 1e6;

void print(const vector<P>& v) {
    printf("%d\n", (int)v.size());
    for (auto& [x, y] : v) printf("%.4f %.4f\n", x, y);
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    vector<P> v;
    const double PI = acos(-1.0);
    if (mode == "edge") {
        switch (seed) {
            case 1: v = {{rndr(-L, L), rndr(-L, L)}}; break;
            case 2: v = {{0, 0}, {3, 4}}; break;
            case 3:
                v = {{95.0129, 61.5432}, {23.1139, 79.1937}, {60.6843, 92.1813}, {48.5982, 73.8207}, {89.1299, 17.6266},
                     {76.2097, 40.5706}, {45.6468, 93.5470}, {1.8504, 91.6904}, {82.1407, 41.0270}, {44.4703, 89.3650}};
                break;
            case 4: v.assign(6, {12.5, -7.25}); break;
            case 5: for (int i = 0; i < 8; ++i) v.push_back({i * 10.0, 0}); shuffle(v.begin(), v.end(), rng); break;
            case 6: for (int i = 0; i < 12; ++i) v.push_back({1000 * cos(2 * PI * i / 12), 1000 * sin(2 * PI * i / 12)}); shuffle(v.begin(), v.end(), rng); break;
            case 7: for (int i = 0; i < 11; ++i) v.push_back({rndr(0, 1), rndr(0, 1)}); v.push_back({L, L}); break;
            case 8: for (int i = 0; i < 3; ++i) for (int j = 0; j < 4; ++j) v.push_back({(double)i, (double)j}); break;
            case 9: v = {{L, L}, {-L, L}, {-L, -L}, {L, -L}, {0.5, 0.25}, {-0.75, 0.5}, {0.125, -0.5}, {0, 0}}; break;
            case 10: for (int i = 0; i < 6; ++i) v.push_back({i * 1.0, 0}), v.push_back({i * 1.0, 100}); break;
            default: return 3;
        }
        print(v);
        return 0;
    }
    if (mode == "max") {
        int n = 1000;
        switch (seed % 4) {
            case 0: for (int i = 0; i < n; ++i) v.push_back({rndr(-L, L), rndr(-L, L)}); break;
            case 1:
                for (int c = 0; c < 10; ++c) {
                    double cx = rndr(-L, L), cy = rndr(-L, L);
                    for (int i = 0; i < n / 10; ++i) v.push_back({cx + rndr(-10, 10), cy + rndr(-10, 10)});
                }
                shuffle(v.begin(), v.end(), rng);
                break;
            case 2: for (int i = 0; i < n; ++i) { double a = rndr(0, 2 * PI); v.push_back({L * cos(a), L * sin(a)}); } break;
            default:
                for (int i = 0; i < 30; ++i) for (int j = 0; j < 30; ++j) v.push_back({i * 1000.0, j * 1000.0});
                for (int i = 0; i < 100; ++i) v.push_back(v[rnd(0, 899)]);
                shuffle(v.begin(), v.end(), rng);
                break;
        }
        print(v);
        return 0;
    }
    int n = rnd(1, 10);
    long long r = rnd(1, 5);
    for (int i = 0; i < n; ++i) v.push_back({(double)rnd(-r, r), (double)rnd(-r, r)});
    print(v);
    return 0;
}
