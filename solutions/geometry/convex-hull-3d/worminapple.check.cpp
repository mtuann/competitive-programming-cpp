// Checker for Kattis worminapple: ./check <in> <sol-out> <brute-out>. Exactly q finite numbers, each >= 0 and within 1e-4 of
// the brute force's (the judge's absolute error). Max tests (no brute output): each at most 2 * 10^4, the largest coordinate range.
#include <cmath>
#include <cstdio>
int fail(const char *why) { fprintf(stderr, "WA: %s\n", why); return 1; }
int main(int argc, char **argv) {
    if (argc < 4) return fail("usage: check <in> <sol-out> <brute-out>");
    FILE *in = fopen(argv[1], "r"), *so = fopen(argv[2], "r"), *br = fopen(argv[3], "r");
    int n, q, t;
    if (!in || !so || fscanf(in, "%d", &n) != 1) return fail("bad input");
    for (int i = 0; i < 3 * n; ++i)
        if (fscanf(in, "%d", &t) != 1) return fail("bad input");
    if (fscanf(in, "%d", &q) != 1) return fail("bad input");
    bool have = true;
    for (int i = 0; i < q; ++i) {
        double s, b;
        if (fscanf(so, "%lf", &s) != 1 || !std::isfinite(s)) return fail("fewer than q numbers");
        if (s < -1e-4 || s > 2e4) return fail("distance out of range");
        have = have && br && fscanf(br, "%lf", &b) == 1;
        if (have && !(fabs(s - b) < 1e-4)) {
            fprintf(stderr, "WA: query %d: got %.9f, expected %.9f\n", i + 1, s, b);
            return 1;
        }
    }
    char extra[8];
    if (fscanf(so, "%7s", extra) == 1) return fail("more than q numbers");
    return 0;
}
