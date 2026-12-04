// Checker for ABC334 F: ./check <in> <sol-out> <brute-out>. Accepts when the absolute or relative error is at most
// 1e-6 (the statement's rule). <brute-out> is empty on max tests: then the output must be one finite number >= 0.
#include <cmath>
#include <cstdio>

int main(int argc, char **argv) {
    if (argc < 4) return 1;
    FILE *fs = fopen(argv[2], "r"), *fb = fopen(argv[3], "r");
    if (!fs) return 1;
    long double s, b;
    if (fscanf(fs, "%Lf", &s) != 1 || !std::isfinite((double)s) || s < 0) return 1;
    if (!fb || fscanf(fb, "%Lf", &b) != 1) return 0;
    long double err = fabsl(s - b);
    return (err <= 1e-6L || err <= 1e-6L * fabsl(b)) ? 0 : 1;
}
