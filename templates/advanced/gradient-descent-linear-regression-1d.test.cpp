// Stress test for gradient-descent-linear-regression-1d.cpp on random data (n <= 12, small x, noisy y):
//  1. the loss (mse_cost) never increases from one epoch to the next with alpha = 1/L, L = the largest
//     eigenvalue of A = (1/n) [[sum x^2, sum x], [sum x, n]];
//  2. when the x are not all equal (mu > 0), |theta_k - theta*|^2 <= (1 - mu/L)^k |theta*|^2, theta* = the
//     least-squares line from the normal equations (theta_0 = 0);
//  3. epochs = 0 returns (0, 0); one epoch matches the gradient formula by hand.
#define main template_demo_main
#include "gradient-descent-linear-regression-1d.cpp"
#undef main

#include <cmath>
#include <random>

mt19937_64 trng(20261203);
int irand(int lo, int hi) { return lo + (int)(trng() % (unsigned long long)(hi - lo + 1)); }

int main() {
    for (int trial = 0; trial < 2000; ++trial) {
        int n = irand(1, 12);
        vector<long double> xs(n), ys(n);
        bool same = trial % 7 == 0;
        for (int i = 0; i < n; ++i) xs[i] = same ? 2 : irand(-6, 6), ys[i] = irand(-20, 20) / 2.0L;
        long double sx = 0, sxx = 0, sy = 0, sxy = 0;
        for (int i = 0; i < n; ++i) sx += xs[i], sxx += xs[i] * xs[i], sy += ys[i], sxy += xs[i] * ys[i];
        long double a = sxx / n, b = sx / n, tr = a + 1, det = a - b * b;
        long double disc = sqrtl(fmaxl(0.0L, tr * tr / 4 - det));
        long double L = tr / 2 + disc, mu = tr / 2 - disc;
        long double alpha = 1 / L;
        long double prev = mse_cost(xs, ys, LinearRegression1DState{});
        for (int k = 1; k <= 60; ++k) {
            auto s = train_linear_regression_1d_batch_gd(xs, ys, alpha, k);
            long double c = mse_cost(xs, ys, s);
            assert(c <= prev + 1e-12L);
            prev = c;
        }
        if (det > 1e-9L) {
            long double w = (sxy / n - b * sy / n) / det, b0 = sy / n - w * b;  // normal equations
            long double R2 = w * w + b0 * b0;
            for (int k : {1, 5, 20, 100, 400}) {
                auto s = train_linear_regression_1d_batch_gd(xs, ys, alpha, k);
                long double e2 = (s.w - w) * (s.w - w) + (s.b - b0) * (s.b - b0);
                assert(e2 <= powl(1 - mu / L, k) * R2 * (1 + 1e-9L) + 1e-18L);
            }
        }
        auto z = train_linear_regression_1d_batch_gd(xs, ys, alpha, 0);
        assert(z.w == 0 && z.b == 0);
        auto one = train_linear_regression_1d_batch_gd(xs, ys, 0.1L, 1);
        assert(fabsl(one.w - 0.1L * sxy / n) < 1e-12L && fabsl(one.b - 0.1L * sy / n) < 1e-12L);
    }
    puts("gradient-descent-linear-regression-1d: all tests passed");
    return 0;
}
