// Problem: Codeforces 106E - Space Rescuers
// Judge: Codeforces
// Source URL: https://codeforces.com/problemset/problem/106/E
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/advanced/gradient-descent/spacerescuers/
//
// Find a point minimizing the largest distance to n points in 3D (the center of the smallest enclosing ball).
// f(x, y, z) = max_i |(x, y, z) - p_i| is convex, so g(x, y) = min_z f and h(x) = min_y g are convex too:
// three nested golden-section searches, each shrinking [-1e4, 1e4] to about 6e-9 in 60 rounds.
// A first-order method (minimax_center in templates/advanced/gradient-descent.cpp) only reaches relative error
// 1/sqrt(k) after k rounds: far too slow for the 1e-6 the judge asks (see the topic page).
#include <cmath>
#include <cstdio>
#include <vector>
using namespace std;

int n;
vector<double> px, py, pz;

double f(double x, double y, double z) {
    double r = 0;
    for (int i = 0; i < n; ++i) {
        double dx = x - px[i], dy = y - py[i], dz = z - pz[i];
        r = fmax(r, dx * dx + dy * dy + dz * dz);
    }
    return sqrt(r);
}

// Golden-section search for the minimum of a convex function on [lo, hi]: one new evaluation per round.
template <class F> double golden(double lo, double hi, F fn, double& best) {
    const double g = (sqrt(5.0) - 1) / 2;  // 0.618...
    double a = hi - g * (hi - lo), b = lo + g * (hi - lo);
    double fa = fn(a), fb = fn(b);
    for (int it = 0; it < 60; ++it) {
        if (fa < fb) hi = b, b = a, fb = fa, a = hi - g * (hi - lo), fa = fn(a);
        else lo = a, a = b, fa = fb, b = lo + g * (hi - lo), fb = fn(b);
    }
    double x = (lo + hi) / 2;
    best = fn(x);
    return x;
}

int main() {
    if (scanf("%d", &n) != 1) return 0;
    px.resize(n), py.resize(n), pz.resize(n);
    for (int i = 0; i < n; ++i) scanf("%lf %lf %lf", &px[i], &py[i], &pz[i]);
    const double L = 1e4;
    double v;
    auto inner = [&](double x, double y) {
        double r;
        golden(-L, L, [&](double z) { return f(x, y, z); }, r);
        return r;
    };
    auto middle = [&](double x) {
        double r;
        golden(-L, L, [&](double y) { return inner(x, y); }, r);
        return r;
    };
    double x = golden(-L, L, middle, v);
    double y = golden(-L, L, [&](double yy) { return inner(x, yy); }, v);
    double z = golden(-L, L, [&](double zz) { return f(x, y, zz); }, v);
    printf("%.10f %.10f %.10f\n", x, y, z);
    return 0;
}
