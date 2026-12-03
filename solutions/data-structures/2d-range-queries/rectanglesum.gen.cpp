// Test generator for Library Checker Rectangle Sum (N, Q <= 2e5, coordinates 0..1e9, weights 0..1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "N Q", N lines "x y w", then Q lines
// "l d r u" with l < r and d < u: the half-open rectangle l <= x < r, d <= y < u.
//   small  N, Q <= 8; coordinates in 0..6 (many ties) or up to 1e9 by seed
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = Q = 2e5; shape by seed % 3: 0 random; 1 every point at one place with weight 1e9 and every
//          rectangle the whole plane (answer 2e14); 2 points on a diagonal, thin rectangles
// Edge cases:
//   1. N = 1, the point on each border of the rectangle (x = l and y = d count, x = r and y = u do not)
//   2. several points at the same (x, y), weights 0 and 1e9
//   3. rectangles of width 1 (r = l + 1) and height 1
//   4. coordinates 0 and 1e9 together, the whole plane [0, 1e9 + 1)
//   5. a rectangle that contains no point, left of, right of, above and below every point
//   6. the page's example (five points, three rectangles)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

struct P { long long x, y, w; };
struct R { long long l, d, r, u; };

void print(const vector<P> &ps, const vector<R> &rs) {
    string out = to_string(ps.size()) + ' ' + to_string(rs.size()) + '\n';
    for (auto [x, y, w] : ps) out += to_string(x) + ' ' + to_string(y) + ' ' + to_string(w) + '\n';
    for (auto [l, d, r, u] : rs) out += to_string(l) + ' ' + to_string(d) + ' ' + to_string(r) + ' ' + to_string(u) + '\n';
    cout << out;
}

const long long C = 1000000000;

bool edge(int c) {
    switch (c) {
        case 1: print({{5, 5, 7}}, {{5, 5, 6, 6}, {4, 4, 5, 9}, {4, 4, 9, 5}, {0, 0, 5, 5}, {5, 0, 9, 9}, {0, 5, 9, 9}}); return true;
        case 2: print({{3, 3, 0}, {3, 3, C}, {3, 3, 1}, {2, 3, C}}, {{3, 3, 4, 4}, {0, 0, 10, 10}, {2, 3, 3, 4}}); return true;
        case 3: print({{1, 1, 1}, {1, 2, 2}, {2, 1, 4}, {2, 2, 8}}, {{1, 0, 2, 3}, {2, 0, 3, 3}, {0, 1, 3, 2}, {0, 2, 3, 3}, {1, 1, 2, 2}}); return true;
        case 4: print({{0, 0, C}, {C, C, C}, {0, C, 1}, {C, 0, 2}}, {{0, 0, C + 1, C + 1}, {0, 0, C, C}, {C, C, C + 1, C + 1}, {0, C, 1, C + 1}}); return true;
        case 5: print({{3, 3, 1}, {4, 5, 2}, {6, 4, 3}}, {{0, 0, 3, 9}, {7, 0, 9, 9}, {0, 0, 9, 3}, {0, 6, 9, 9}, {4, 3, 5, 5}}); return true;
        case 6: print({{1, 1, 5}, {3, 2, 1}, {2, 5, 7}, {5, 3, 2}, {4, 4, 3}}, {{2, 2, 5, 6}, {1, 1, 6, 6}, {6, 1, 10, 10}}); return true;
    }
    return false;
}

R randomRect(long long hi) {
    long long a = rnd(0, hi), b = rnd(0, hi), c = rnd(0, hi), d = rnd(0, hi);
    if (a == b) ++b;
    if (c == d) ++d;
    return {min(a, b), min(c, d), max(a, b), max(c, d)};
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<P> ps;
    vector<R> rs;
    if (mode == "max") {
        const int N = 200000, Q = 200000;
        int shape = seed % 3;
        for (int i = 0; i < N; ++i) {
            if (shape == 1) ps.push_back({7, 7, C});
            else if (shape == 2) { long long t = rnd(0, C); ps.push_back({t, t, rnd(0, C)}); }
            else ps.push_back({rnd(0, C), rnd(0, C), rnd(0, C)});
        }
        for (int i = 0; i < Q; ++i) {
            if (shape == 1) rs.push_back({0, 0, C, C});
            else if (shape == 2) { long long t = rnd(0, C - 5); rs.push_back({t, 0, t + 5, C}); }
            else rs.push_back(randomRect(C));
        }
    } else {
        long long hi = seed % 2 ? 6 : C;
        int n = rnd(1, 8), q = rnd(1, 8);
        for (int i = 0; i < n; ++i) ps.push_back({rnd(0, hi), rnd(0, hi), rnd(0, 9)});
        for (int i = 0; i < q; ++i) rs.push_back(randomRect(hi));
    }
    print(ps, rs);
    return 0;
}
