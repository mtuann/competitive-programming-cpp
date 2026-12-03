// Generator for Euclidean MST.  Usage: ./gen <seed> [small|edge|max]
//
// Edge cases (./gen k edge, exit code 3 after the last one):
//   1  N = 1 (the answer is empty)
//   2  N = 2
//   3  all points equal (every edge has length 0)
//   4  a cluster of duplicates plus three distinct points
//   5  ten collinear points on a horizontal line, shuffled (no Delaunay triangle at all, only the path)
//   6  collinear points on a diagonal with repeated copies
//   7  the four corners of a square (cocircular: two Delaunay triangulations, equal-weight MSTs)
//   8  a shuffled 6 x 6 grid (cocircular quadruples everywhere, many ties)
//   9  the 12 lattice points on the circle of radius 5, plus its center
//  10  the four extreme corners (+-1e4, +-1e4) and the origin
//  11  the official sample
//  12  a long collinear run and one point just off it (very thin triangles)
//  13  two far clusters (the MST must cross with one long edge)
//
// small: 1..12 points; coordinates in [-3, 3] (duplicates, collinear and cocircular), [-30, 30], or the full [-1e4, 1e4].
// max:   N = 200000 in six shapes by seed: uniform random, a 447 x 447 grid (cocircular everywhere), points on one line
//        (with duplicates), a slender strip y in [0, 3], points near a circle, and all points equal.

#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <random>
#include <utility>
#include <vector>

using namespace std;

using ll = long long;
static const ll LIM = 10000;

mt19937_64 rng;
ll rnd(ll lo, ll hi) { return lo + (ll)(rng() % (unsigned long long)(hi - lo + 1)); }

void emit(vector<pair<ll, ll>> p) {
    printf("%d\n", (int)p.size());
    for (auto [x, y] : p) printf("%lld %lld\n", x, y);
}

int main(int argc, char **argv) {
    ll seed = argc > 1 ? atoll(argv[1]) : 1;
    const char *mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    vector<pair<ll, ll>> p;
    if (!strcmp(mode, "edge")) {
        switch (seed) {
            case 1: p = {{3, -7}}; break;
            case 2: p = {{-10000, 10000}, {10000, -10000}}; break;
            case 3: p.assign(5, {4, 4}); break;
            case 4: p = {{0, 0}, {0, 0}, {0, 0}, {5, 0}, {0, 0}, {5, 5}, {-1, 2}}; break;
            case 5:
                for (int i = 0; i < 10; ++i) p.push_back({3 * i - 9, 2});
                shuffle(p.begin(), p.end(), rng);
                break;
            case 6: p = {{2, 2}, {-1, -1}, {5, 5}, {2, 2}, {0, 0}, {5, 5}, {9, 9}}; break;
            case 7: p = {{0, 0}, {4, 0}, {4, 4}, {0, 4}}; break;
            case 8:
                for (int x = 0; x < 6; ++x)
                    for (int y = 0; y < 6; ++y) p.push_back({x, y});
                shuffle(p.begin(), p.end(), rng);
                break;
            case 9:
                for (int x = -5; x <= 5; ++x)
                    for (int y = -5; y <= 5; ++y)
                        if (x * x + y * y == 25) p.push_back({x, y});
                p.push_back({0, 0});
                break;
            case 10: p = {{-LIM, -LIM}, {LIM, -LIM}, {LIM, LIM}, {-LIM, LIM}, {0, 0}}; break;
            case 11: p = {{-1, -1}, {-6, 4}, {-9, -7}, {2, 5}, {-7, 6}}; break;
            case 12:
                for (int i = 0; i < 12; ++i) p.push_back({800 * i - 4400, 0});
                p.push_back({1, 1});
                break;
            case 13:
                for (int i = 0; i < 5; ++i) p.push_back({-LIM + rnd(0, 20), -LIM + rnd(0, 20)});
                for (int i = 0; i < 5; ++i) p.push_back({LIM - rnd(0, 20), LIM - rnd(0, 20)});
                break;
            default: return 3;
        }
        emit(p);
        return 0;
    }
    if (!strcmp(mode, "max")) {
        const int N = 200000;
        int shape = (int)(seed % 6);
        if (shape == 0) {
            for (int i = 0; i < N; ++i) p.push_back({rnd(-LIM, LIM), rnd(-LIM, LIM)});
        } else if (shape == 1) {
            for (int x = 0; x < 447 && (int)p.size() < N; ++x)
                for (int y = 0; y < 447 && (int)p.size() < N; ++y) p.push_back({x * 40 - LIM + 1, y * 40 - LIM + 1});
            shuffle(p.begin(), p.end(), rng);
        } else if (shape == 2) {
            for (int i = 0; i < N; ++i) {
                ll t = rnd(-5000, 5000);
                p.push_back({2 * t, -t});
            }
        } else if (shape == 3) {
            for (int i = 0; i < N; ++i) p.push_back({rnd(-LIM, LIM), rnd(0, 3)});
        } else if (shape == 4) {
            for (int i = 0; i < N; ++i) {
                double a = (double)rnd(0, 1000000000) / 1e9 * 2 * M_PI;
                ll r = 9990 + rnd(0, 9);
                p.push_back({(ll)llround(r * cos(a)), (ll)llround(r * sin(a))});
            }
        } else {
            p.assign(N, {1234, -5678});
        }
        emit(p);
        return 0;
    }
    int n = (int)rnd(1, 12);
    int range = (int)(seed % 3);
    ll R = range == 0 ? 3 : range == 1 ? 30 : LIM;
    for (int i = 0; i < n; ++i) p.push_back({rnd(-R, R), rnd(-R, R)});
    emit(p);
    return 0;
}
