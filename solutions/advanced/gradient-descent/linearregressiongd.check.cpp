// Checker for the Linear Regression Gradient Descent Benchmark: ./check <in> <sol-out> <brute-out>.
// Accepts w and b within 1e-6 * max(1, |value|) of the brute force (the two compute the same iterates in a
// different order, so they agree only up to rounding). Max tests (no brute output): two finite numbers.
#include <cmath>
#include <cstdio>
int fail(const char* why) { fprintf(stderr, "WA: %s\n", why); return 1; }
int main(int argc, char** argv) {
    if (argc < 4) return fail("usage: check <in> <sol-out> <brute-out>");
    FILE* so = fopen(argv[2], "r");
    double w, b;
    if (!so || fscanf(so, "%lf %lf", &w, &b) != 2 || !std::isfinite(w) || !std::isfinite(b)) return fail("need two finite numbers");
    FILE* br = fopen(argv[3], "r");
    double bw, bb;
    if (!br || fscanf(br, "%lf %lf", &bw, &bb) != 2) return 0;
    if (fabs(w - bw) > 1e-6 * fmax(1.0, fabs(bw)) || fabs(b - bb) > 1e-6 * fmax(1.0, fabs(bb))) {
        fprintf(stderr, "WA: got %.10f %.10f, expected %.10f %.10f\n", w, b, bw, bb);
        return 1;
    }
    return 0;
}
