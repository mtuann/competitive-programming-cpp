// Brute force for Kattis bottles: the exact antiderivative of pi * P(x)^2 (P^2 expanded as a polynomial of degree
// <= 20, integrated term by term in long double) and 200 bisection steps per mark. No Simpson, no Newton.
#include <cstdio>
#include <cmath>
int main() {
    int n, tc = 0;
    while (scanf("%d", &n) == 1) {
        long double a[11], q[21] = {0}, xl, xh;
        for (int i = 0; i <= n; ++i) { double v; scanf("%lf", &v); a[i] = v; }
        double l, h; int inc;
        scanf("%lf %lf %d", &l, &h, &inc);
        xl = l, xh = h;
        for (int i = 0; i <= n; ++i) for (int j = 0; j <= n; ++j) q[i + j] += a[i] * a[j];
        auto F = [&](long double x) { long double r = 0; for (int i = 2 * n; i >= 0; --i) r = r * x + q[i] / (i + 1); return r * x; };
        const long double PI = acosl(-1.0L);
        auto V = [&](long double t) { return PI * (F(xl + t) - F(xl)); };
        long double total = V(xh - xl);
        printf("Case %d: %.2f\n", ++tc, (double)total);
        int cnt = 0;
        for (int k = 1; k <= 8 && k * inc <= total; ++k) {
            long double lo = 0, hi = xh - xl;
            for (int it = 0; it < 200; ++it) { long double m = (lo + hi) / 2; if (V(m) < k * inc) lo = m; else hi = m; }
            printf(cnt++ ? " %.2f" : "%.2f", (double)((lo + hi) / 2));
        }
        puts(cnt ? "" : "insufficient volume");
    }
    return 0;
}
