// Test generator for CSES 2195 Convex Hull (3 <= n <= 2e5, |x|, |y| <= 1e9, distinct points,
// the hull has positive area).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, then n lines "x y".
//   small  3 <= n <= 9 on a grid of radius 2..5 (many collinear points), retried until valid
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 2e5; shape by seed % 4: 0 random in [-1e9, 1e9]; 1 every point on the border of
//          the square [-1e9, 1e9]^2 (all on the hull, 4 long collinear sides); 2 the parabola
//          y = x^2 - 1e9 for |x| <= 31622 (63 245 corners, the whole hull) plus random points inside;
//          3 a line of 199 999 points plus one point off it (a thin triangle)
// Edge cases:
//   1. n = 3, a triangle
//   2. a square with the midpoint of every side and its center (collinear boundary points)
//   3. vertical left and right sides with several points each (ties in x)
//   4. the corners of [-1e9, 1e9]^2 and points on its sides (an int cross product overflows)
//   5. (0, 0) on the diagonal between (-1e9, -1e9) and (1e9, 1e9): exact arithmetic needed
//   6. a near-miss: (0, 0) just inside the edge (-1e9, -1e9) -> (1e9, 1e9 - 1)
//   7. one long side full of points plus one apex (a thin triangle)
//   8. every point on a convex curve (all are corners)
//   9. four corners and only interior points (answer 4)
//  10. the CSES sample
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <set>
#include <string>
#include <utility>
#include <vector>
using namespace std;
typedef pair<long long, long long> P;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<P> &p) {
    string s = to_string(p.size()) + "\n";
    for (auto [x, y] : p) s += to_string(x) + ' ' + to_string(y) + '\n';
    cout << s;
}

bool valid(const vector<P> &p) {  // distinct and not all collinear
    if (p.size() < 3 || set<P>(p.begin(), p.end()).size() != p.size()) return false;
    for (size_t i = 2; i < p.size(); ++i)
        if ((__int128)(p[1].first - p[0].first) * (p[i].second - p[0].second) !=
            (__int128)(p[1].second - p[0].second) * (p[i].first - p[0].first))
            return true;
    return false;
}

bool edge(int c) {
    const long long B = 1000000000;
    switch (c) {
        case 1: print({{0, 0}, {5, 1}, {2, 4}}); return true;
        case 2: print({{0, 0}, {2, 0}, {4, 0}, {4, 2}, {4, 4}, {2, 4}, {0, 4}, {0, 2}, {2, 2}}); return true;
        case 3: print({{0, 3}, {0, 0}, {0, 1}, {3, 2}, {3, 0}, {3, 5}, {1, 2}, {2, 1}}); return true;
        case 4: print({{-B, -B}, {B, -B}, {B, B}, {-B, B}, {0, -B}, {B, 0}, {0, B}, {-B, 0}, {1, 1}}); return true;
        case 5: print({{-B, -B}, {B, B}, {B, -B}, {0, 0}, {-B + 1, -B + 1}}); return true;
        case 6: print({{-B, -B}, {B, B - 1}, {-B, B}, {0, 0}}); return true;
        case 7: print({{0, 0}, {1, 0}, {2, 0}, {3, 0}, {4, 0}, {5, 0}, {6, 0}, {3, 1}}); return true;
        case 8: print({{-3, 9}, {-2, 4}, {-1, 1}, {0, 0}, {1, 1}, {2, 4}, {3, 9}}); return true;
        case 9: print({{0, 0}, {6, 0}, {6, 6}, {0, 6}, {1, 1}, {2, 3}, {5, 5}, {3, 1}, {4, 4}}); return true;
        case 10: print({{2, 1}, {2, 5}, {3, 3}, {4, 3}, {4, 4}, {6, 3}}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<P> p;
    if (mode == "max") {
        const int N = 200000;
        const long long B = 1000000000;
        int shape = seed % 4;
        set<P> seen;
        auto add = [&](long long x, long long y) {
            if ((int)p.size() < N && seen.insert({x, y}).second) p.push_back({x, y});
        };
        if (shape == 1) {
            const long long step = 2 * B / (N / 4);  // 40 000
            for (long long t = -B; t < B; t += step) add(t, -B), add(B, t), add(-t, B), add(-B, -t);
        } else if (shape == 2) {
            for (long long x = -31622; x <= 31622; ++x) add(x, x * x - B);
            while ((int)p.size() < N) {
                long long x = rnd(-31000, 31000);
                add(x, rnd(x * x - B + 1, -49117));  // below the chord between the two ends
            }
        } else if (shape == 3) {
            for (long long i = 0; i < N - 1; ++i) add(-B + 10000 * i, 7);
            add(0, B);
        }
        while ((int)p.size() < N) add(rnd(-B, B), rnd(-B, B));
        shuffle(p.begin(), p.end(), rng);
    } else {
        do {
            p.clear();
            int n = rnd(3, 9), r = rnd(2, 5);
            set<P> seen;
            for (int i = 0; i < n; ++i) {
                P q = {rnd(-r, r), rnd(-r, r)};
                if (seen.insert(q).second) p.push_back(q);
            }
        } while (!valid(p));
    }
    print(p);
    return 0;
}
