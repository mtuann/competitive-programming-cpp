// Test generator for Luogu P4357: 2 <= N <= 1e5, 1 <= K <= min(100, N(N-1)/2), 0 <= X, Y < 2^31.
// Prints "N K", then N lines "X Y". The statement does not say that the points are distinct, so some tests repeat points.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  N <= 8, coordinates at most 6 (many equal distances); readable
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 1e5, K = 100; shape by seed % 6: 0 uniform in the full box; 1 integer points near a circle of radius
//          2^30 - 1 (every point has a partner almost 2R away); 2 two far clusters (about N^2/4 pairs almost tied);
//          3 half of the points in a 31 x 31 cluster, half on a 60-degree arc of radius 2^30 around it (nearly all pairs
//          between them are almost tied: branch and bound on a k-d tree fails); 4 one vertical line; 5 a 316 x 316 grid
// Edge cases:
//   1. the official sample
//   2. N = 2, K = 1, the two corners of the box: the largest possible value, 2 (2^31 - 1)^2
//   3. K = N(N-1)/2: the smallest distance
//   4. all points equal: the answer is 0
//   5. a square: the 2 diagonals tie, K = 2 and the sides come next (K = 3 in case 6)
//   6. the same square, K = 3
//   7. 14 collinear points, K = 50
//   8. 60 random points in the full box, K = 7 (a box bound kept in int prunes the wrong boxes)
//   9. two different points, each repeated 6 times, K = 36: exactly the 36 tied pairs between the two places
//  10. the same points, K = 37: the answer is 0
//  11. 8 points with collinear runs and parallel sides on the hull, K = 1: the answer is 18, a pair of
//      opposite corners
//  12. 12 points on one line of slope -1 across the full box, K = 20: a hull with two corners in every round
//  13. an octagon whose corners are close to the corners of the full box, K = 4: squared distances
//      near 2^63, cross products of differences up to 2^31
#include <cmath>
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <utility>
#include <vector>
using namespace std;

using ll = long long;
using P = pair<ll, ll>;
mt19937_64 rng;
ll rnd(ll lo, ll hi) { return lo + (ll)(rng() % (unsigned long long)(hi - lo + 1)); }
const ll M = (1LL << 31) - 1;

void print(int k, const vector<P>& v) {
    string out = to_string(v.size()) + ' ' + to_string(k) + '\n';
    for (auto& [x, y] : v) out += to_string(x) + ' ' + to_string(y) + '\n';
    cout << out;
}

bool edge(int c) {
    vector<P> v;
    switch (c) {
        case 1: print(5, {{0, 0}, {0, 1}, {1, 0}, {1, 1}, {2, 0}, {2, 1}, {1, 2}, {0, 2}, {3, 0}, {3, 1}}); return true;
        case 2: print(1, {{0, 0}, {M, M}}); return true;
        case 3: print(10, {{0, 0}, {5, 1}, {9, 9}, {2, 7}, {6, 1}}); return true;
        case 4: print(3, {{4, 4}, {4, 4}, {4, 4}}); return true;
        case 5: print(2, {{0, 0}, {0, 5}, {5, 0}, {5, 5}}); return true;
        case 6: print(3, {{0, 0}, {0, 5}, {5, 0}, {5, 5}}); return true;
        case 7:
            for (int i = 0; i < 14; ++i) v.push_back({i * 3, 40 - i});
            print(50, v);
            return true;
        case 8:
            for (int i = 0; i < 60; ++i) v.push_back({rnd(0, M), rnd(0, M)});
            print(7, v);
            return true;
        case 9: case 10:
            for (int i = 0; i < 12; ++i) v.push_back(i % 2 ? P{3, 9} : P{8, 1});
            print(c + 27, v);
            return true;
        case 11:
            print(1, {{0, 0}, {1, 0}, {2, 0}, {3, 2}, {3, 3}, {2, 3}, {0, 3}, {0, 1}});
            return true;
        case 12:
            for (int i = 0; i < 12; ++i) v.push_back({M / 11 * i, M - M / 11 * i});
            print(20, v);
            return true;
        case 13: print(4, {{1, 0}, {M - 1, 0}, {M, 1}, {M, M - 1}, {M - 1, M}, {1, M}, {0, M - 1}, {0, 1}}); return true;
    }
    return false;
}

int main(int argc, char** argv) {
    ll seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<P> v;
    if (mode == "max") {
        const int N = 100000, shape = seed % 6;
        for (int i = 0; i < N; ++i) {
            if (shape == 1) {
                const double R = (1 << 30) - 1, a = rnd(0, 1000000000) * 6.283185307179586e-9;
                v.push_back({llround((1 << 30) + R * cos(a)), llround((1 << 30) + R * sin(a))});
            } else if (shape == 2) v.push_back(i % 2 ? P{rnd(0, 1000), rnd(0, 1000)} : P{M - rnd(0, 1000), M - rnd(0, 1000)});
            else if (shape == 3) {
                const double R = 1 << 30, a = 0.2617993877991494 + rnd(0, 1000000000) * 1.0471975511965976e-9;
                v.push_back(i % 2 ? P{llround(R * cos(a)), llround(R * sin(a))} : P{rnd(0, 30), rnd(0, 30)});
            } else if (shape == 5) v.push_back({i % 316 * 1000, i / 316 * 1000});
            else if (shape == 4) v.push_back({77, rnd(0, M)});
            else v.push_back({rnd(0, M), rnd(0, M)});
        }
        print(100, v);
        return 0;
    }
    int n = rnd(2, 8), r = rnd(1, 6);
    for (int i = 0; i < n; ++i) v.push_back({rnd(0, r), rnd(0, r)});
    print(rnd(1, n * (n - 1) / 2), v);
    return 0;
}
