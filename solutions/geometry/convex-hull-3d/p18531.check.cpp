// Checker for Luogu P18531: ./check <in> <sol-out> <brute-out>. Exactly two finite numbers, area and volume, each right when
// |a - b| <= 10^-9 * max(1, |b|) (the judge's rule; the judge gives part of the points for one right number, we do not).
// Max tests (no brute output): area and volume positive, at most those of the cube [-m, m]^3 (m = the largest |coordinate|), and
// the isoperimetric inequality 36 * pi * volume^2 <= area^3, which holds for every solid.
#include <cmath>
#include <cstdio>
int fail(const char *why) { fprintf(stderr, "WA: %s\n", why); return 1; }
bool wrong(double a, double b) { return !(fabs(a - b) <= 1e-9 * fmax(1, fabs(b))); }
int main(int argc, char **argv) {
    if (argc < 4) return fail("usage: check <in> <sol-out> <brute-out>");
    FILE *in = fopen(argv[1], "r"), *so = fopen(argv[2], "r"), *br = fopen(argv[3], "r");
    double n, c, m = 0, a, v, A, V;
    if (!in || !so || fscanf(in, "%lf", &n) != 1) return fail("bad input");
    while (fscanf(in, "%lf", &c) == 1) m = fmax(m, fabs(c));
    char extra[8];
    if (fscanf(so, "%lf %lf", &a, &v) != 2 || !std::isfinite(a) || !std::isfinite(v)) return fail("need two finite numbers");
    if (fscanf(so, "%7s", extra) == 1) return fail("more than two numbers");
    const double E = 1 + 1e-9;
    if (a <= 0 || v <= 0 || a > 24 * m * m * E || v > 8 * m * m * m * E) return fail("out of range");
    if (36 * acos(-1.0) * v * v > a * a * a * E) return fail("no solid has this area and volume");
    if (!br || fscanf(br, "%lf %lf", &A, &V) != 2) return 0;
    if (wrong(a, A) || wrong(v, V)) {
        fprintf(stderr, "WA: got %.15g %.15g, expected %.15g %.15g\n", a, v, A, V);
        return 1;
    }
    return 0;
}
