// Stress test: numerical-methods.cpp on integrals and roots with known exact values: Simpson is exact for cubics,
// random polynomials against their exact antiderivatives, sqrt / sin / exp; roots of random monotone functions,
// and the classic inputs where plain Newton cycles (x^3 - 2x + 2 from 0) or diverges (atan from 1.5).
#define main template_demo_main
#include "numerical-methods.cpp"
#undef main

#include <cassert>
#include <random>
#include <vector>

static bool close(double got, double want, double tol) { return fabs(got - want) <= tol * fmax(1.0, fabs(want)); }

int main() {
    mt19937_64 rng(11);
    auto uni = [&](double lo, double hi) { return lo + (hi - lo) * (double)(rng() >> 11) / 9007199254740992.0; };
    // worked examples of the page
    auto g = [](double x) { return x * x - 2; };
    auto dg = [](double x) { return 2 * x; };
    assert(close(bisect(g, 0, 2), sqrt(2.0), 1e-14) && close(newton_safe(g, dg, 0, 2), sqrt(2.0), 1e-15));
    auto s = [](double x) { return sqrt(x); };
    assert(close(adaptive_simpson(s, 0, 4, 1e-10), 16.0 / 3, 1e-9));
    assert(close(simpson_composite(s, 0, 4, 1000), 16.0 / 3, 1e-4));
    assert(fabs(simpson_composite([](double x) { return x * x * x; }, 0, 2, 2) - 4) < 1e-12);   // exact for cubics
    assert(close(adaptive_simpson([](double x) { return sin(x); }, 0, M_PI), 2, 1e-9));
    assert(close(adaptive_simpson([](double x) { return exp(x); }, -3, 2), exp(2.0) - exp(-3.0), 1e-9));
    // the error target is met on a root singularity, a narrow peak and a kink (eps 1e-4 and 1e-6)
    for (double eps : {1e-4, 1e-6}) {
        assert(fabs(adaptive_simpson(s, 0, 4, eps) - 16.0 / 3) <= eps);
        assert(fabs(adaptive_simpson([](double x) { return 1 / (1 + 100 * x * x); }, -1, 1, eps) - 0.2 * atan(10.0)) <= eps);
        double kink = (2.0 / 3) * (pow(1.3, 1.5) + pow(1.7, 1.5));
        assert(fabs(adaptive_simpson([](double x) { return sqrt(fabs(x - 1.3)); }, 0, 3, eps) - kink) <= eps);
    }
    // random polynomials of degree <= 8: integral against the antiderivative
    for (int round = 0; round < 300; ++round) {
        int deg = (int)(rng() % 9);
        vector<double> c(deg + 1);
        for (auto& x : c) x = uni(-3, 3);
        auto P = [&](double x) { double r = 0; for (int i = deg; i >= 0; --i) r = r * x + c[i]; return r; };
        auto I = [&](double x) { double r = 0; for (int i = deg; i >= 0; --i) r = r * x + c[i] / (i + 1); return r * x; };
        double a = uni(-2, 1), b = a + uni(0.1, 3);
        double want = I(b) - I(a);
        assert(fabs(adaptive_simpson(P, a, b, 1e-11) - want) < 1e-8);
        if (deg <= 3) assert(fabs(simpson_composite(P, a, b, 2) - want) < 1e-9);
        assert(fabs(simpson_composite(P, a, b, 2000) - want) < 1e-6);
    }
    // roots of random increasing functions x^3 + p x + q (p > 0) and of tanh(x - r) + small slope
    for (int round = 0; round < 2000; ++round) {
        double p = uni(0.01, 5), r = uni(-5, 5);
        auto f = [&](double x) { return x * x * x + p * x - (r * r * r + p * r); };   // root exactly r
        auto df = [&](double x) { return 3 * x * x + p; };
        double lo = r - uni(0.1, 10), hi = r + uni(0.1, 10);
        assert(fabs(newton_safe(f, df, lo, hi) - r) < 1e-9);
        assert(fabs(bisect(f, lo, hi) - r) < 1e-9);
        auto h = [&](double x) { return tanh(x - r) + 1e-3 * (x - r); };             // flat far away: Newton overshoots
        auto dh = [&](double x) { double t = tanh(x - r); return 1 - t * t + 1e-3; };
        assert(fabs(newton_safe(h, dh, lo, hi) - r) < 1e-9);
    }
    // plain Newton fails on these; the safeguarded one must not
    auto cyc = [](double x) { return x * x * x - 2 * x + 2; };                       // from 0: 0, 1, 0, 1, ...
    auto dcyc = [](double x) { return 3 * x * x - 2; };
    double root = newton_safe(cyc, dcyc, -3, 0);
    assert(fabs(cyc(root)) < 1e-12 && root > -1.77 && root < -1.76);
    double z = newton_safe([](double x) { return atan(x); }, [](double x) { return 1 / (1 + x * x); }, -1, 1.5);
    assert(fabs(z) < 1e-12);
    // the reverse orientation (f(lo) > 0 > f(hi)) works too
    assert(fabs(bisect([](double x) { return 1 - x; }, 0, 3) - 1) < 1e-12);
    assert(fabs(newton_safe([](double x) { return 1 - x * x * x; }, [](double x) { return -3 * x * x; }, 0, 3) - 1) < 1e-12);
    printf("numerical-methods: ok\n");
    return 0;
}
