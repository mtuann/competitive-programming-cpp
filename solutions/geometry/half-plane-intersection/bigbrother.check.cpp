// Checker for Big Brother: the answer is a real number, so it is compared with Kattis' tolerance
// (relative error at most 1e-6 OR absolute error at most 0.1).
// Usage: ./check <input> <solution-output> <brute-output>
// On max tests <brute-output> is empty; the checker then verifies the number itself:
// it must be finite, non-negative and at most the area of the whole polygon (the kernel is a subset).

#include <cmath>
#include <cstdio>
#include <vector>

using namespace std;

using ld = long double;

bool read_area(const char *path, ld &out) {
    FILE *f = fopen(path, "r");
    if (!f) return false;
    double v;
    int got = fscanf(f, "%lf", &v);
    fclose(f);
    if (got != 1) return false;
    out = static_cast<ld>(v);
    return true;
}

int main(int argc, char **argv) {
    if (argc < 4) {
        fprintf(stderr, "usage: check <in> <sol_out> <brute_out>\n");
        return 1;
    }

    FILE *fin = fopen(argv[1], "r");
    if (!fin) {
        fprintf(stderr, "cannot open input\n");
        return 1;
    }
    int n = 0;
    if (fscanf(fin, "%d", &n) != 1) {
        fclose(fin);
        fprintf(stderr, "bad input\n");
        return 1;
    }
    vector<long long> xs(n), ys(n);
    for (int i = 0; i < n; ++i)
        if (fscanf(fin, "%lld %lld", &xs[i], &ys[i]) != 2) {
            fclose(fin);
            fprintf(stderr, "bad input\n");
            return 1;
        }
    fclose(fin);

    ld twice = 0;
    for (int i = 0; i < n; ++i) {
        int j = (i + 1) % n;
        twice += static_cast<ld>(xs[i]) * ys[j] - static_cast<ld>(ys[i]) * xs[j];
    }
    ld polygon = fabsl(twice) / 2.0L;

    ld got;
    if (!read_area(argv[2], got)) {
        fprintf(stderr, "solution printed no number\n");
        return 1;
    }
    if (!isfinite(static_cast<double>(got))) {
        fprintf(stderr, "solution printed %Lf (not finite)\n", got);
        return 1;
    }
    if (got < -0.1L) {
        fprintf(stderr, "negative area %Lf\n", got);
        return 1;
    }
    if (got > polygon + 0.1L + 1e-6L * polygon) {
        fprintf(stderr, "kernel area %Lf exceeds the polygon area %Lf\n", got, polygon);
        return 1;
    }

    ld want;
    if (!read_area(argv[3], want)) return 0;   // max test: no reference answer

    ld diff = fabsl(got - want);
    if (diff <= 0.1L || diff <= 1e-6L * fabsl(want)) return 0;
    fprintf(stderr, "wrong area: got %Lf, expected %Lf\n", got, want);
    return 1;
}
