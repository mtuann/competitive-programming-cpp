// Problem: Curvy Little Bottles (ICPC World Finals 2012, problem B)
// Judge: Kattis
// Source URL: https://open.kattis.com/problems/bottles
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/numerical-methods/bottles/
// Approach: exact integration. P has degree n <= 10, so P^2 is a polynomial q of degree <= 20 and its antiderivative
//           F(x) = sum q_i x^(i+1) / (i+1) is exact: V(h) = pi (F(xlow + h) - F(xlow)). V is increasing, so each mark
//           k * inc is found by bisection on [0, xhigh - xlow] (100 halvings of a length <= 200 reach 1e-28).
//           No Simpson, no Newton: O(n^2 + 8 * 100 * n) per case.
// Precision: the risk of this route. F(x) is a sum of terms up to about 1e4 * 100^21 when |x| is near 100, and
//            V is a difference of two such values (at most 1000): cancellation. long double (80-bit on x86 judges,
//            but only 64-bit double on Apple Silicon) passes the whole kit, including its interval at negative x;
//            adaptive Simpson on P^2 itself (the main solution) never forms these large values.

#include <cmath>
#include <cstdio>

int main() {
    int n, tc = 0;
    while (scanf("%d", &n) == 1) {
        long double a[11], q[21] = {0};
        for (int i = 0; i <= n; ++i) {
            double v;
            scanf("%lf", &v);
            a[i] = v;
        }
        double lo_in, hi_in;
        int inc;
        scanf("%lf %lf %d", &lo_in, &hi_in, &inc);
        long double xl = lo_in, xh = hi_in;
        for (int i = 0; i <= n; ++i)
            for (int j = 0; j <= n; ++j) q[i + j] += a[i] * a[j];  // q = P^2
        auto F = [&](long double x) {  // antiderivative of q with F(0) = 0, by Horner
            long double r = 0;
            for (int i = 2 * n; i >= 0; --i) r = r * x + q[i] / (i + 1);
            return r * x;
        };
        const long double PI = acosl(-1.0L);
        auto V = [&](long double h) { return PI * (F(xl + h) - F(xl)); };
        long double total = V(xh - xl);
        printf("Case %d: %.2f\n", ++tc, (double)total);
        int marks = 0;
        for (int k = 1; k <= 8 && k * inc <= total; ++k) {
            long double lo = 0, hi = xh - xl;
            for (int it = 0; it < 100; ++it) {
                long double mid = (lo + hi) / 2;
                if (V(mid) < k * inc) lo = mid;
                else hi = mid;
            }
            printf(marks++ ? " %.2f" : "%.2f", (double)((lo + hi) / 2));
        }
        puts(marks ? "" : "insufficient volume");
    }
    return 0;
}
