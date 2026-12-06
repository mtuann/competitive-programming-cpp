// Test generator for CSES 2194 Minimum Euclidean Distance (2 <= n <= 2e5, distinct points, |x|, |y| <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, then n lines "x y".
//   small  2 <= n <= 10 distinct points on a grid of radius 3, 10 or 1e9 (by seed % 3)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 2e5; shape by seed % 4: 0 random in [-1e9, 1e9]; 1 one vertical line x = 0 (the strip never
//          shrinks: only the y-window keeps the scan short); 2 a 447 x 447 grid with spacing 1 (ties in x and y,
//          answer 1); 3 a 448 x 447 grid with spacing 4e6 and one close pair placed last in x (best stays large
//          until the end)
// Edge cases:
//   1. n = 2
//   2. the CSES sample (answer 2)
//   3. n = 2 at opposite corners (-1e9, -1e9), (1e9, 1e9): answer 8e18 (int overflows)
//   4. every point on one vertical line (equal x)
//   5. every point on one horizontal line (equal y)
//   6. the closest point sits exactly at x = p.x - d when it is needed (removal must use <, not <=)
//   7. the needed point sits exactly at y = p.y + d (the window's upper end must be closed)
//   8. the corners and side midpoints of [-1e9, 1e9]^2 (answer 1e18)
//   9. a 5 x 5 grid (many ties, answer 1)
//  10. (0, 0) and (999999999, 999999998): answer 1999999994000000005, not exact in double
//  11. the closest pair is not adjacent in x order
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

bool edge(int c) {
    const long long B = 1000000000;
    switch (c) {
        case 1: print({{3, -4}, {0, 0}}); return true;
        case 2: print({{2, 1}, {4, 4}, {1, 2}, {6, 3}}); return true;
        case 3: print({{-B, -B}, {B, B}}); return true;
        case 4: print({{0, 9}, {0, 0}, {0, 4}, {0, 20}, {0, 7}, {0, -6}}); return true;
        case 5: print({{9, 0}, {0, 0}, {4, 0}, {20, 0}, {7, 0}, {-6, 0}}); return true;
        case 6: print({{10, 0}, {11, 5}, {15, 0}}); return true;  // best 26, d = 5, then (10,0)-(15,0) = 25
        case 7: print({{0, 10}, {3, 5}, {4, 0}}); return true;  // best 34, d = 5, then (4,0)-(3,5) = 26 at y = 0 + d
        case 8: print({{-B, -B}, {0, -B}, {B, -B}, {B, 0}, {B, B}, {0, B}, {-B, B}, {-B, 0}}); return true;
        case 9: {
            vector<P> p;
            for (int x = 0; x < 5; ++x)
                for (int y = 0; y < 5; ++y) p.push_back({x, y});
            print(p);
            return true;
        }
        case 10: print({{0, 0}, {999999999, 999999998}}); return true;
        case 11: print({{0, 0}, {1, 100}, {2, 1}, {3, 200}, {4, -150}}); return true;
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
    set<P> seen;
    auto add = [&](long long x, long long y) {
        if (seen.insert({x, y}).second) p.push_back({x, y});
    };
    if (mode == "max") {
        const int N = 200000;
        const long long B = 1000000000;
        int shape = seed % 4;
        if (shape == 1) {
            for (int i = 0; i < N; ++i) add(0, -B + 7000LL * i + rnd(0, 6000));
        } else if (shape == 2) {
            for (int x = 0; x < 447 && (int)p.size() < N; ++x)
                for (int y = 0; y < 447 && (int)p.size() < N; ++y) add(x * 1LL - 223, y * 1LL - 223);
        } else if (shape == 3) {
            for (int x = 0; x < 448 && (int)p.size() < N - 2; ++x)
                for (int y = 0; y < 447 && (int)p.size() < N - 2; ++y) add(-B + 4000000LL * x, -B + 4000000LL * y);
            add(B, 5), add(B - 3, 1);  // the only close pair, rightmost
        }
        while ((int)p.size() < N) add(rnd(-B, B), rnd(-B, B));
        shuffle(p.begin(), p.end(), rng);
    } else {
        int n = rnd(2, 10);
        long long r = seed % 3 == 0 ? 3 : seed % 3 == 1 ? 10 : 1000000000;
        while ((int)p.size() < n) add(rnd(-r, r), rnd(-r, r));
    }
    print(p);
    return 0;
}
