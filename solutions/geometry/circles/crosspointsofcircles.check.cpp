// Checker for Cross Points of Circles (AOJ CGL_7_E): ./check <in> <sol-out> <brute-out>.
// Accepts four numbers x1 y1 x2 y2 when each is within 1e-6 of the brute force's (the judge's "error less than
// 0.000001"). Always (also on max tests, where <brute-out> is empty): both points lie on both circles within
// 1e-6, and the order is "smaller x first, then smaller y" up to 1e-9.
#include <cmath>
#include <cstdio>
int fail(const char *why) { fprintf(stderr, "WA: %s\n", why); return 1; }
int main(int argc, char **argv) {
    if (argc < 4) return fail("usage: check <in> <sol-out> <brute-out>");
    FILE *in = fopen(argv[1], "r");
    long double x1, y1, r1, x2, y2, r2;
    if (!in || fscanf(in, "%Lf %Lf %Lf %Lf %Lf %Lf", &x1, &y1, &r1, &x2, &y2, &r2) != 6) return fail("bad input");
    FILE *so = fopen(argv[2], "r");
    long double s[4];
    for (auto &v : s)
        if (!so || fscanf(so, "%Lf", &v) != 1 || !std::isfinite(v)) return fail("need four finite numbers");
    for (int k = 0; k < 4; k += 2) {
        long double d1 = hypotl(s[k] - x1, s[k + 1] - y1), d2 = hypotl(s[k] - x2, s[k + 1] - y2);
        if (fabsl(d1 - r1) > 1e-6L || fabsl(d2 - r2) > 1e-6L) {
            fprintf(stderr, "WA: point (%.10Lf, %.10Lf) is not on both circles (%.3Le, %.3Le)\n", s[k], s[k + 1], d1 - r1, d2 - r2);
            return 1;
        }
    }
    if (s[2] < s[0] - 1e-9L || (fabsl(s[2] - s[0]) <= 1e-9L && s[3] < s[1] - 1e-9L)) return fail("points not in order");
    FILE *br = fopen(argv[3], "r");
    long double b[4];
    for (auto &v : b)
        if (!br || fscanf(br, "%Lf", &v) != 1) return 0;  // max test: no brute output
    for (int k = 0; k < 4; ++k)
        if (fabsl(s[k] - b[k]) > 1e-6L) {
            fprintf(stderr, "WA: value %d is %.10Lf, expected %.10Lf\n", k + 1, s[k], b[k]);
            return 1;
        }
    return 0;
}
