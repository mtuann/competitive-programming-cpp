// Checker for Intersection of a Circle and a Polygon (AOJ CGL_7_H): ./check <in> <sol-out> <brute-out>.
// Accepts one finite number within 1e-5 of the brute force's (the judge's "error less than 0.00001").
// Always (also on max tests, where <brute-out> is empty): 0 <= area <= min(pi r^2, polygon area) + 1e-5.
#include <cmath>
#include <cstdio>
#include <vector>
int fail(const char *why) { fprintf(stderr, "WA: %s\n", why); return 1; }
int main(int argc, char **argv) {
    if (argc < 4) return fail("usage: check <in> <sol-out> <brute-out>");
    FILE *in = fopen(argv[1], "r");
    int n;
    double r;
    if (!in || fscanf(in, "%d %lf", &n, &r) != 2) return fail("bad input");
    std::vector<double> x(n), y(n);
    for (int i = 0; i < n; ++i)
        if (fscanf(in, "%lf %lf", &x[i], &y[i]) != 2) return fail("bad input");
    double twice = 0;
    for (int i = 0; i < n; ++i) twice += x[i] * y[(i + 1) % n] - y[i] * x[(i + 1) % n];
    double bound = fmin(acos(-1.0) * r * r, fabs(twice) / 2);
    FILE *so = fopen(argv[2], "r");
    double s;
    if (!so || fscanf(so, "%lf", &s) != 1 || !std::isfinite(s)) return fail("need one finite number");
    if (s < -1e-5 || s > bound + 1e-5) {
        fprintf(stderr, "WA: area %.9f outside [0, %.9f]\n", s, bound);
        return 1;
    }
    FILE *br = fopen(argv[3], "r");
    double b;
    if (!br || fscanf(br, "%lf", &b) != 1) return 0;     // max test: no brute output
    if (fabs(s - b) > 1e-5) {
        fprintf(stderr, "WA: got %.9f, expected %.9f\n", s, b);
        return 1;
    }
    return 0;
}
