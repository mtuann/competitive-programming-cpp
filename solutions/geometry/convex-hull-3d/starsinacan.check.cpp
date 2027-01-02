// Checker for Kattis starsinacan: ./check <in> <sol-out> <brute-out>. One finite number > 0 within a relative error of 1e-6 of
// the brute force's. Max tests (no brute output): positive and at most twice 2000 * pi * 2e6, the can whose
// base contains a side of the box [-1000, 1000]^3 (a loose sanity bound).
#include <cmath>
#include <cstdio>
int fail(const char *why) { fprintf(stderr, "WA: %s\n", why); return 1; }
int main(int argc, char **argv) {
    if (argc < 4) return fail("usage: check <in> <sol-out> <brute-out>");
    FILE *so = fopen(argv[2], "r"), *br = fopen(argv[3], "r");
    double s, b;
    if (!so || fscanf(so, "%lf", &s) != 1 || !std::isfinite(s)) return fail("need one finite number");
    if (s <= 0 || s > 2000 * acos(-1.0) * 2e6 * 2) return fail("volume out of range");
    if (!br || fscanf(br, "%lf", &b) != 1) return 0;
    if (fabs(s - b) > 1e-6 * fabs(b)) {
        fprintf(stderr, "WA: got %.10f, expected %.10f\n", s, b);
        return 1;
    }
    return 0;
}
