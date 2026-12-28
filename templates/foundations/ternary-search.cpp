// Template: ternary search for the minimum of a unimodal function
// Signal: f falls, then rises (or is convex), and you want its smallest value; the domain is huge.
// Assumes: (integer versions) inclusive value domain [lo, hi] (both ends are candidates); f is convex
//          (f(x+1) - f(x) never decreases) or strictly unimodal. Plateaus away from the minimum break it.
// Exposes:
//   ternary_min(lo, hi, f)        integer x in [lo, hi] with the smallest f(x); about 2 log_{3/2}(hi - lo) calls
//   slope_min(lo, hi, f)          the same minimum value, always at the leftmost such x (ternary_min may return
//                                 another point of a flat bottom); binary search on f(x) <= f(x + 1), 2 log2 calls
//   ternary_min_real(lo, hi, f)   real x minimizing f on [lo, hi], fixed number of iterations
//   golden_min_real(lo, hi, f)    the same with one new call of f per iteration (golden-section search)
// Complexity: O(log(hi - lo)) calls of f for the integer versions, a fixed number for the real ones.
// Main trap: f is not unimodal, or the loop makes no progress (see the page). For a maximum, pass the negated function.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/patterns/ternary-search/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/ternary-search/devuandhisbrother/
// Invariant (integer versions): some minimum point of f lies in [lo, hi].

#include <cmath>
#include <iostream>

using namespace std;

template <class F>
long long ternary_min(long long lo, long long hi, F f) {
    while (hi - lo > 2) {
        long long m1 = lo + (hi - lo) / 3;
        long long m2 = hi - (hi - lo) / 3;
        if (f(m1) < f(m2)) {
            hi = m2 - 1;  // every x >= m2 is worse than m1
        } else {
            lo = m1 + 1;  // some minimum lies right of m1
        }
    }
    long long best = lo;  // at most 3 candidates are left
    for (long long x = lo + 1; x <= hi; ++x)
        if (f(x) < f(best)) best = x;
    return best;
}

template <class F>
long long slope_min(long long lo, long long hi, F f) {
    long long l = lo - 1, r = hi;  // first_true idiom on is_good(x) = f(x) <= f(x + 1): l bad, r good, answer in (l, r]
    while (r - l > 1) {
        long long mid = l + (r - l) / 2;
        if (f(mid) <= f(mid + 1)) {
            r = mid;
        } else {
            l = mid;
        }
    }
    return r;  // first x with f(x) <= f(x + 1): the leftmost minimum
}

template <class F>
double ternary_min_real(double lo, double hi, F f, int iterations = 100) {
    for (int it = 0; it < iterations; ++it) {
        double m1 = lo + (hi - lo) / 3;
        double m2 = hi - (hi - lo) / 3;
        if (f(m1) < f(m2)) {
            hi = m2;
        } else {
            lo = m1;
        }
    }
    return (lo + hi) / 2;
}

template <class F>
double golden_min_real(double lo, double hi, F f, int iterations = 100) {
    const double g = (sqrt(5.0) - 1) / 2;  // 0.618...: the kept part of the interval
    double m1 = hi - g * (hi - lo), m2 = lo + g * (hi - lo);
    double f1 = f(m1), f2 = f(m2);
    for (int it = 0; it < iterations; ++it) {
        if (f1 < f2) {  // keep [lo, m2]; the old m1 becomes the new m2
            hi = m2, m2 = m1, f2 = f1;
            m1 = hi - g * (hi - lo), f1 = f(m1);
        } else {        // keep [m1, hi]; the old m2 becomes the new m1
            lo = m1, m1 = m2, f1 = f2;
            m2 = lo + g * (hi - lo), f2 = f(m2);
        }
    }
    return (lo + hi) / 2;
}

int main() {
    auto f = [](long long x) { return (x - 7) * (x - 7) + 3; };
    cout << ternary_min(-100, 100, f) << ' ' << slope_min(-100, 100, f) << '\n';  // 7 7
    auto g = [](double x) { return (x - 1.5) * (x - 1.5); };
    cout << ternary_min_real(-10, 10, g) << ' ' << golden_min_real(-10, 10, g) << '\n';  // 1.5 1.5
    return 0;
}
