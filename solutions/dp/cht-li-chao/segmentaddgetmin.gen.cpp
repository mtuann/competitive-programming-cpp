// Test generator for Library Checker segment_add_get_min (1 <= N, Q <= 2e5, -1e9 <= l < r <= 1e9,
// |a|, |p| <= 1e9, |b| <= 1e18). Usage: ./gen <seed> [small|edge|max]   (default small).
// Prints N Q, N lines "l r a b" (the segment y = a x + b on l <= x < r), then Q queries
// ("0 l r a b" adds a segment, "1 p" asks the minimum at x = p, or INFINITY).
//   small  N = 1..5, Q = 1..10, coordinates in [-6, 6], |a| <= 4, |b| <= 20 (shared endpoints, ties, INFINITY)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = Q = 2e5; shape by seed % 4: 0 random over the full ranges, 1 every segment the whole range
//          [-1e9, 1e9) as tangents of a parabola (every line on the envelope), 2 short segments (length <= 3)
//          and queries near them (many INFINITY), 3 extreme values only (a, p = +-1e9, b = +-1e18,
//          the longest segments: answers near +-2e18)
// Edge cases:
//   1. official example 00             2. official example 01 (INFINITY, then 0)
//   3. query exactly at r (excluded) and at l (included)
//   4. extremes: values +-2e18 at p = +-1e9, segment [-1e9, 1e9) and p = 1e9 itself (not covered)
//   5. N = 1, Q = 1, a query point no segment covers
//   6. nested segments with equal slopes      7. the same segment added three times
//   8. no query at all (Q adds only: empty output)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

bool edge(int k) {
    switch (k) {
        case 1: cout << "2 8\n-3 3 -1 -1\n0 7 0 1\n1 -1\n1 -2\n1 0\n1 2\n0 -4 2 0 -10\n1 -2\n1 0\n1 2\n"; return true;
        case 2: cout << "1 2\n-10 0 0 0\n1 0\n1 -1\n"; return true;
        case 3: cout << "2 4\n0 5 1 0\n5 9 -1 3\n1 5\n1 4\n1 9\n1 0\n"; return true;
        case 4:
            cout << "2 5\n-1000000000 1000000000 1000000000 1000000000000000000\n"
                    "-1000000000 1000000000 -1000000000 -1000000000000000000\n"
                    "1 -1000000000\n1 999999999\n1 1000000000\n"
                    "0 999999999 1000000000 1000000000 -1000000000000000000\n1 999999999\n";
            return true;
        case 5: cout << "1 1\n0 1 3 4\n1 1\n"; return true;
        case 6: cout << "3 6\n-10 10 2 5\n-5 5 2 3\n-1 1 2 -4\n1 -10\n1 -5\n1 0\n1 1\n1 4\n1 9\n"; return true;
        case 7: cout << "1 3\n-2 2 1 1\n0 -2 2 1 1\n0 -2 2 1 1\n1 -2\n"; return true;
        case 8: cout << "1 2\n0 3 1 1\n0 1 2 3 4\n0 -5 5 0 0\n"; return true;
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
    int n = mx ? 200000 : (int)rnd(1, 5), q = mx ? 200000 : (int)rnd(1, 10);
    long long cmax = mx ? A : 6, amax = mx ? A : 4, bmax = mx ? B : 20;
    int shape = mx ? (int)(seed % 4) : -1;
    auto seg = [&]() {
        long long l, r, a, b;
        if (shape == 1) {
            long long t = rnd(-30000, 30000);
            l = -A, r = A, a = -2 * t, b = t * t;
        } else if (shape == 2) {
            l = rnd(-1000, 1000), r = l + rnd(1, 3), a = rnd(-amax, amax), b = rnd(-bmax, bmax);
        } else if (shape == 3) {
            l = -A, r = A, a = rnd(0, 1) ? A : -A, b = rnd(0, 1) ? B : -B;
        } else {
            l = rnd(-cmax, cmax), r = rnd(-cmax, cmax);
            while (l == r) r = rnd(-cmax, cmax);
            if (l > r) swap(l, r);
            a = rnd(-amax, amax), b = rnd(-bmax, bmax);
        }
        cout << l << ' ' << r << ' ' << a << ' ' << b << '\n';
    };
    auto point = [&]() -> long long {
        if (shape == 2) return rnd(-1005, 1005);
        if (shape == 3) return rnd(0, 1) ? A - 1 : -A;
        return rnd(-cmax, cmax);
    };
    cout << n << ' ' << q << '\n';
    for (int i = 0; i < n; ++i) seg();
    for (int i = 0; i < q; ++i) {
        if (rnd(0, 1)) { cout << "0 "; seg(); }
        else cout << "1 " << point() << '\n';
    }
    return 0;
}
