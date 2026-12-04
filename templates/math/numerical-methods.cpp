// Template: numerical methods: bisection, safeguarded Newton's method, composite and adaptive Simpson integration
// Signal: "find x with f(x) = target" for a smooth monotone f with no closed form; "the area / volume / length
//         defined by an integral" with absolute or relative error 1e-6; a derivative is available for Newton.
// Assumes: f is continuous on [lo, hi] (bisection, Newton) or smooth on [a, b] (Simpson); doubles throughout;
//          answers are accepted with an error tolerance; no arrays or ranges.
// Exposes: bisect(f, lo, hi, iters) for f(lo) <= 0 <= f(hi) (or the reverse), newton_safe(f, df, lo, hi, iters),
//          simpson_composite(f, a, b, n) with n even, adaptive_simpson(f, a, b, eps, max_depth).
// Complexity: bisection 1 bit per step (100 steps reach double precision on any range); Newton doubles the correct
//             digits per step near a simple root; composite Simpson n + 1 evaluations with error O(h^4);
//             adaptive Simpson evaluations only where the integrand is not yet resolved. O(max_depth) stack.
// Main trap: plain Newton leaves the bracket when f'(x) is near 0 (keep the bracket and fall back to bisection);
//            adaptive Simpson with an absolute eps on a huge integral never stops (cap the depth) and with too
//            few points can miss a narrow spike entirely (split at known breakpoints first).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/numerical-methods/

#include <cmath>
#include <cstdio>
#include <functional>

using namespace std;

// A root of f in [lo, hi], where f(lo) and f(hi) have opposite signs (or one is 0).
double bisect(const function<double(double)>& f, double lo, double hi, int iters = 100) {
    bool lo_negative = f(lo) <= 0;
    for (int i = 0; i < iters; ++i) {
        double mid = (lo + hi) / 2;
        if ((f(mid) <= 0) == lo_negative) lo = mid; else hi = mid;
    }
    return (lo + hi) / 2;
}

// Newton's method that never leaves the bracket [lo, hi] (f(lo), f(hi) of opposite signs): a Newton step
// outside the bracket, or one that does not shrink it fast enough, is replaced by a bisection step.
double newton_safe(const function<double(double)>& f, const function<double(double)>& df, double lo, double hi,
                   int iters = 100) {
    double flo = f(lo);
    if (flo == 0) return lo;
    if (f(hi) == 0) return hi;
    double x = (lo + hi) / 2;
    for (int i = 0; i < iters; ++i) {
        double fx = f(x);
        if (fx == 0) return x;
        if ((fx < 0) == (flo < 0)) lo = x, flo = fx; else hi = x;   // keep the sign change inside [lo, hi]
        double d = df(x), next = lo - 1;
        if (d != 0) {
            double step = fx / d;                                     // the Newton step
            if (fabs(step) <= 1e-15 * fmax(1.0, fabs(x))) return x - step;   // converged
            next = x - step;
        }
        if (!(next > lo && next < hi)) next = (lo + hi) / 2;          // outside the bracket: bisect
        if (hi - lo <= 1e-15 * fmax(1.0, fabs(x))) return next;       // the bracket itself is tiny
        x = next;
    }
    return x;
}

// Composite Simpson rule with n (even) subintervals of width h = (b - a) / n: error O(h^4) for smooth f.
double simpson_composite(const function<double(double)>& f, double a, double b, int n) {
    double h = (b - a) / n, s = f(a) + f(b);
    for (int i = 1; i < n; ++i) s += f(a + i * h) * (i % 2 ? 4 : 2);
    return s * h / 3;
}

// Simpson on [a, b] from f(a), f(m), f(b).
static double simpson_rule(double a, double b, double fa, double fm, double fb) { return (b - a) / 6 * (fa + 4 * fm + fb); }

static double adaptive_rec(const function<double(double)>& f, double a, double b, double eps, double whole, double fa,
                           double fm, double fb, int depth) {
    double m = (a + b) / 2, lm = (a + m) / 2, rm = (m + b) / 2;
    double flm = f(lm), frm = f(rm);
    double left = simpson_rule(a, m, fa, flm, fm), right = simpson_rule(m, b, fm, frm, fb);
    double delta = left + right - whole;
    if (depth <= 0 || fabs(delta) <= 15 * eps) return left + right + delta / 15;   // Richardson correction
    return adaptive_rec(f, a, m, eps / 2, left, fa, flm, fm, depth - 1) +
           adaptive_rec(f, m, b, eps / 2, right, fm, frm, fb, depth - 1);
}

// Integral of f over [a, b] with an absolute error target eps (heuristic: |S2 - S1| <= 15 eps per piece).
double adaptive_simpson(const function<double(double)>& f, double a, double b, double eps = 1e-10, int max_depth = 50) {
    double fa = f(a), fb = f(b), fm = f((a + b) / 2);
    return adaptive_rec(f, a, b, eps, simpson_rule(a, b, fa, fm, fb), fa, fm, fb, max_depth);
}

int main() {
    auto g = [](double x) { return x * x - 2; };
    auto dg = [](double x) { return 2 * x; };
    printf("%.12f %.12f\n", bisect(g, 0, 2), newton_safe(g, dg, 0, 2));                       // sqrt(2) twice
    auto s = [](double x) { return sqrt(x); };
    printf("%.12f %.12f\n", simpson_composite(s, 0, 4, 1000), adaptive_simpson(s, 0, 4, 1e-10)); // 16/3
    return 0;
}
