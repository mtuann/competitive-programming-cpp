// Kattis bottles, Curvy Little Bottles (ICPC World Finals 2012): the bottle is y = P(x) on [xlow, xhigh] turned
// around the x-axis. Print its volume, then the heights of the first (at most 8) marks every inc units of volume.
// V(h) = pi * integral of P(x)^2 over [xlow, xlow + h] (adaptive Simpson), and each mark solves V(h) = k * inc
// by Newton's method with V'(h) = pi * P(xlow + h)^2 > 0, kept inside a bracket.
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/numerical-methods/
#include <cmath>
#include <cstdio>
#include <vector>
using namespace std;

int n;
double a[11], xlow, xhigh;
double P(double x) { double r = 0; for (int i = n; i >= 0; --i) r = r * x + a[i]; return r; }
double area(double x) { double p = P(x); return M_PI * p * p; }      // cross-section at x

double simpson(double l, double r, double fl, double fm, double fr) { return (r - l) / 6 * (fl + 4 * fm + fr); }
double adapt(double l, double r, double eps, double whole, double fl, double fm, double fr, int depth) {
    double m = (l + r) / 2, lm = (l + m) / 2, rm = (m + r) / 2, flm = area(lm), frm = area(rm);
    double left = simpson(l, m, fl, flm, fm), right = simpson(m, r, fm, frm, fr), delta = left + right - whole;
    if (depth <= 0 || fabs(delta) <= 15 * eps) return left + right + delta / 15;
    return adapt(l, m, eps / 2, left, fl, flm, fm, depth - 1) + adapt(m, r, eps / 2, right, fm, frm, fr, depth - 1);
}
double volume(double l, double r) {                                  // pi * integral of P^2 over [l, r]
    if (r <= l) return 0;
    double fl = area(l), fm = area((l + r) / 2), fr = area(r);
    return adapt(l, r, 1e-9, simpson(l, r, fl, fm, fr), fl, fm, fr, 40);
}

int main() {
    int tc = 0;
    while (scanf("%d", &n) == 1) {
        for (int i = 0; i <= n; ++i) scanf("%lf", &a[i]);
        int inc;
        scanf("%lf %lf %d", &xlow, &xhigh, &inc);
        double H = xhigh - xlow, total = volume(xlow, xhigh);
        printf("Case %d: %.2f\n", ++tc, total);
        vector<double> marks;
        double lo = 0;                                               // the previous mark: V(lo) < target
        for (int k = 1; k <= 8 && k * inc <= total; ++k) {
            double target = k * inc, hi = H, h = lo, vlo = volume(xlow, xlow + lo);
            // safeguarded Newton on g(h) = V(h) - target, g(lo) < 0 < g(hi); V is computed from the last mark
            for (int it = 0; it < 100 && hi - lo > 1e-9; ++it) {
                double g = vlo + volume(xlow + lo, xlow + h) - target;
                if (g < 0) { vlo += volume(xlow + lo, xlow + h); lo = h; } else hi = h;
                double next = h - g / area(xlow + h);                // Newton step, V'(h) = area
                h = (next > lo && next < hi) ? next : (lo + hi) / 2; // outside the bracket: bisect
            }
            marks.push_back(h);
            lo = h;
        }
        if (marks.empty()) { puts("insufficient volume"); continue; }
        for (size_t i = 0; i < marks.size(); ++i) printf("%.2f%c", marks[i], i + 1 == marks.size() ? '\n' : ' ');
    }
    return 0;
}
