// Template: discrete derivative (second differences) for a sum of piecewise linear functions
// Signal: a cost F(x) = sum of terms like c * |x - h|, c * max(0, x - p), a * x + b over one integer x
//         with a small domain [lo, hi] (up to about 10^7 values); you want F at EVERY x, or its
//         minimum when F is not convex (ternary search would fail there).
// Assumes: inclusive integer domain [lo, hi] with lo <= hi; every term has integer breakpoints;
//          all values of F and all partial sums fit in long long (switch to __int128 otherwise).
// Exposes:
//   PiecewiseLinearSum s(lo, hi)
//   s.add_linear(a, b)      F(x) += a * x + b
//   s.add_ramp(p, c)        F(x) += c * max(0, x - p)        (any p, also outside [lo, hi])
//   s.add_abs(h, c)         F(x) += c * |x - h|               = c * (h - x) + 2c * max(0, x - h)
//   s.values()              vector v with v[x - lo] = F(x), x = lo..hi
// Complexity: O(1) per term, O(hi - lo) for values(); memory O(hi - lo).
// Main trap: the slope of c * max(0, x - p) changes between x = p and x = p + 1, so the mark goes
//            at step p + 1 (d2[p + 1 - lo]), not at p.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/patterns/ternary-search/
// Invariant: F(lo) = val0, F(x) - F(x - 1) = slope0 + d2[1] + ... + d2[x - lo] for lo < x <= hi.

#include <iostream>
#include <vector>

using namespace std;

struct PiecewiseLinearSum {
    long long lo, hi;
    long long val0 = 0;    // F(lo)
    long long slope0 = 0;  // slope of the terms already linear on the whole domain
    vector<long long> d2;  // d2[k] = change of the slope F(lo + k) - F(lo + k - 1), k = 1..hi - lo

    PiecewiseLinearSum(long long lo_, long long hi_) : lo(lo_), hi(hi_), d2(hi_ - lo_ + 1, 0) {}

    void add_linear(long long a, long long b) {
        val0 += a * lo + b;
        slope0 += a;
    }

    void add_ramp(long long p, long long c) {
        if (p >= hi) return;  // zero on the whole domain
        if (p < lo) {         // already rising at lo: a linear term
            val0 += c * (lo - p);
            slope0 += c;
            return;
        }
        d2[p + 1 - lo] += c;  // F(p + 1) - F(p) is the first step that gains c
    }

    void add_abs(long long h, long long c) {
        add_linear(-c, c * h);
        add_ramp(h, 2 * c);
    }

    vector<long long> values() const {
        vector<long long> v(hi - lo + 1);
        v[0] = val0;
        long long slope = slope0;
        for (long long k = 1; k <= hi - lo; ++k) {
            slope += d2[k];           // first prefix pass: F'(x)
            v[k] = v[k - 1] + slope;  // second prefix pass: F(x)
        }
        return v;
    }
};

int main() {
    // SPOJ KOPC12A sample: heights 1 2 3, costs 10 100 1000 -> 120.
    long long h[] = {1, 2, 3}, c[] = {10, 100, 1000};
    PiecewiseLinearSum s(1, 3);
    for (int i = 0; i < 3; ++i) s.add_abs(h[i], c[i]);
    vector<long long> v = s.values();
    long long best = v[0];
    for (long long x : v) best = min(best, x);
    cout << best << '\n';  // 120
    return 0;
}
