// Test generator for Library Checker Minimum Enclosing Circle: 2 <= N <= 1e5, |x|, |y| <= 1e4, points distinct.
// Prints N, then N lines "x y".
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  N <= 9, coordinates in [-r, r] with r <= 5 (many cocircular and collinear points); readable
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 1e5 (fewer when the shape has fewer distinct points); shape by seed % 6:
//          0 uniform in the full box; 1 random points sorted by distance from the origin (each new point grows the
//          circle: quadratic without the shuffle); 2 lattice points within 1 of a circle of radius about 9000
//          (integer center, near-ties); 3 the 108 lattice points of x^2 + y^2 = 1105^2 plus random inner points,
//          shifted; 4 a thin strip |y| <= 1 (nearly collinear); 5 a 316 x 316 grid with step 63
// Edge cases:
//   1. N = 2
//   2. the official sample
//   3. five collinear points: only the two ends are on the circle
//   4. a square and its center: four cocircular corners
//   5. an obtuse triangle: the longest side is a diameter, the third point is inside
//   6. an acute triangle where the circle on the farthest pair misses the third point
//   7. a right triangle: the third point is exactly on the diameter circle (Thales, dot = 0)
//   8. the 12 lattice points of x^2 + y^2 = 25 and three inner points
//   9. the four corners of the box, (0, 0) and (10^4, 0): the largest coordinates
//  10. the 108 points of x^2 + y^2 = 1105^2 and 4 points with x^2 + y^2 = 1105^2 - 13 (near-ties), shifted
//  11. a thin triangle (-10^4, 0), (10^4, 0), (0, 1) and (0, -1): nearly collinear
//  12. 40 points on the line y = x sorted from the middle outwards (each point extends the circle)
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <set>
#include <string>
#include <utility>
#include <vector>
using namespace std;

using P = pair<long long, long long>;
mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
const long long L = 10000;

void print(const vector<P>& v) {
    string out = to_string(v.size()) + '\n';
    for (auto& [x, y] : v) out += to_string(x) + ' ' + to_string(y) + '\n';
    cout << out;
}

vector<P> ring(long long R, long long cx, long long cy, long long minus = 0) {   // x^2 + y^2 = R^2 - minus
    vector<P> v;
    for (long long x = -R; x <= R; ++x)
        for (long long y = -R; y <= R; ++y)
            if (x * x + y * y == R * R - minus) v.push_back({x + cx, y + cy});
    return v;
}

vector<P> shuffled(vector<P> v) {
    shuffle(v.begin(), v.end(), rng);
    return v;
}

bool edge(int c) {
    switch (c) {
        case 1: print({{0, 0}, {3, 4}}); return true;
        case 2: print({{-1, 1}, {0, 0}, {0, -1}, {1, 3}, {1, -2}, {2, 0}, {3, 2}, {4, 1}}); return true;
        case 3: print({{-4, -2}, {-2, -1}, {0, 0}, {2, 1}, {4, 2}}); return true;
        case 4: print({{0, 0}, {2, 0}, {2, 2}, {0, 2}, {1, 1}}); return true;
        case 5: print({{0, 0}, {10, 0}, {5, 1}}); return true;
        case 6: print({{0, 0}, {10, 0}, {5, 9}}); return true;
        case 7: print({{0, 0}, {6, 0}, {0, 8}}); return true;
        case 8: {
            vector<P> v = ring(5, 0, 0);
            v.push_back({0, 0}), v.push_back({1, 2}), v.push_back({-2, 1});
            print(shuffled(v));
            return true;
        }
        case 9: print({{-L, -L}, {L, L}, {L, -L}, {-L, L}, {0, 0}, {L, 0}}); return true;
        case 10: {
            vector<P> v = ring(1105, 2000, -3000), w = ring(1105, 2000, -3000, 13);
            v.insert(v.end(), w.begin(), w.end());
            print(shuffled(v));
            return true;
        }
        case 11: print({{-L, 0}, {L, 0}, {0, 1}, {0, -1}}); return true;
        case 12: {
            vector<P> v;
            for (int t = 0; t < 20; ++t) v.push_back({t, t}), v.push_back({-t - 1, -t - 1});
            print(v);
            return true;
        }
    }
    return false;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        const int N = 100000;
        set<P> S;
        vector<P> v;
        int shape = seed % 6;
        if (shape == 0) {
            while ((int)S.size() < N) S.insert({rnd(-L, L), rnd(-L, L)});
            v = shuffled(vector<P>(S.begin(), S.end()));
        } else if (shape == 1) {
            while ((int)S.size() < N) S.insert({rnd(-L, L), rnd(-L, L)});
            v.assign(S.begin(), S.end());
            sort(v.begin(), v.end(), [](const P& a, const P& b) {
                return a.first * a.first + a.second * a.second < b.first * b.first + b.second * b.second;
            });
        } else if (shape == 2) {
            long long R = rnd(8500, 9500), cx = rnd(-200, 200), cy = rnd(-200, 200);
            for (long long x = -R; x <= R; ++x) {
                long long y = 0;
                while ((y + 1) * (y + 1) + x * x <= R * R) ++y;   // grows with |x| small; fine for one test
                for (long long dy = -1; dy <= 1; ++dy)
                    for (long long s : {1LL, -1LL})
                        if (rng() % 2) S.insert({x + cx, s * (y + dy) + cy});
            }
            while ((int)S.size() < N) {
                long long x = rnd(-R / 2, R / 2), y = rnd(-R / 2, R / 2);
                S.insert({x + cx, y + cy});
            }
            v = shuffled(vector<P>(S.begin(), S.end()));
        } else if (shape == 3) {
            long long cx = rnd(-8000, 8000), cy = rnd(-8000, 8000);
            for (auto& p : ring(1105, cx, cy)) S.insert(p);
            while ((int)S.size() < N) {
                long long x = rnd(-780, 780), y = rnd(-780, 780);     // inside: 780^2 * 2 < 1105^2
                S.insert({x + cx, y + cy});
            }
            v = shuffled(vector<P>(S.begin(), S.end()));
        } else if (shape == 4) {
            while ((int)S.size() < 60000) S.insert({rnd(-L, L), rnd(-1, 1)});
            v = shuffled(vector<P>(S.begin(), S.end()));
        } else {
            for (long long i = 0; i < 316; ++i)
                for (long long j = 0; j < 316; ++j) v.push_back({-L + 63 * i, -L + 63 * j});
            v = shuffled(v);
        }
        print(v);
        return 0;
    }
    int n = rnd(2, 9), r = rnd(1, 5);
    set<P> S;
    n = min(n, (2 * r + 1) * (2 * r + 1));
    while ((int)S.size() < n) S.insert({rnd(-r, r), rnd(-r, r)});
    print(shuffled(vector<P>(S.begin(), S.end())));
    return 0;
}
