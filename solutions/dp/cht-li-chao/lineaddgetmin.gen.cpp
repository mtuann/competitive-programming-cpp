// Test generator for Library Checker line_add_get_min (1 <= N, Q <= 2e5, |a|, |p| <= 1e9, |b| <= 1e18).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints N Q, N lines "a b", then Q queries
// ("0 a b" adds a line, "1 p" asks the minimum at x = p).
//   small  N = 1..5, Q = 1..8, |a|, |p| <= 5, |b| <= 20 (equal slopes and ties are common)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = Q = 2e5; shape by seed % 4: 0 random over the full ranges, 1 tangents of a parabola
//          (a = -2t, b = t^2: every line is on the envelope), 2 all slopes equal, 3 extreme values only
//          (a, p in {-1e9, 1e9}, b in {-1e18, 1e18}: answers near +-2e18)
// Edge cases:
//   1. the official example             2. N = 1, Q = 1, one query
//   3. extremes: a = 1e9, b = 1e18 at p = 1e9 and a = -1e9, b = -1e18 at p = 1e9 (values +-2e18)
//   4. parallel lines (equal a), then a lower one added
//   5. the same line added three times  6. lines crossing exactly at an integer x, queried there
//   7. queries only, no added lines after the first
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

bool edge(int k) {
    switch (k) {
        case 1: cout << "2 8\n-1 -1\n0 1\n1 -1\n1 -2\n1 0\n1 2\n0 0 -10\n1 -2\n1 0\n1 2\n"; return true;
        case 2: cout << "1 1\n3 -4\n1 2\n"; return true;
        case 3: cout << "1 4\n1000000000 1000000000000000000\n1 1000000000\n0 -1000000000 -1000000000000000000\n1 1000000000\n1 -1000000000\n"; return true;
        case 4: cout << "2 4\n2 5\n2 3\n1 0\n0 2 -7\n1 4\n1 -4\n"; return true;
        case 5: cout << "1 4\n1 1\n0 1 1\n0 1 1\n1 0\n1 -3\n"; return true;
        case 6: cout << "2 3\n1 0\n-1 4\n1 2\n1 1\n1 3\n"; return true;
        case 7: cout << "3 5\n0 5\n1 0\n-1 0\n1 -5\n1 -1\n1 0\n1 1\n1 5\n"; return true;
        default: return false;
    }
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    const long long A = 1000000000LL, B = 1000000000000000000LL;
    bool mx = mode == "max";
    int n = mx ? 200000 : (int)rnd(1, 5), q = mx ? 200000 : (int)rnd(1, 8);
    long long amax = mx ? A : 5, bmax = mx ? B : 20, pmax = mx ? A : 5;
    int shape = mx ? (int)(seed % 4) : -1;
    auto line = [&]() -> pair<long long, long long> {
        if (shape == 1) { long long t = rnd(-30000, 30000); return {-2 * t, t * t}; }
        if (shape == 2) return {7, rnd(-bmax, bmax)};
        if (shape == 3) return {rnd(0, 1) ? A : -A, rnd(0, 1) ? B : -B};
        return {rnd(-amax, amax), rnd(-bmax, bmax)};
    };
    auto point = [&]() -> long long { return shape == 3 ? (rnd(0, 1) ? A : -A) : rnd(-pmax, pmax); };
    cout << n << ' ' << q << '\n';
    for (int i = 0; i < n; ++i) { auto [a, b] = line(); cout << a << ' ' << b << '\n'; }
    for (int i = 0; i < q; ++i) {
        if (rnd(0, 1)) { auto [a, b] = line(); cout << "0 " << a << ' ' << b << '\n'; }
        else cout << "1 " << point() << '\n';
    }
    return 0;
}
