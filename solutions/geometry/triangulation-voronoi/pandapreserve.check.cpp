// Checker for Panda Preserve: a real answer, accepted with an absolute or relative error of at most 1e-6 (the statement's
// rule). Usage: ./check <in> <sol_out> <brute_out>. On max tests (<brute_out> empty) the number itself is checked: finite,
// non-negative, and at most the largest distance between two vertices (every point of the park is that close to a vertex).

#include <algorithm>
#include <cmath>
#include <cstdio>
#include <vector>

using namespace std;

bool read_num(const char *path, double &v) {
    FILE *f = fopen(path, "r");
    if (!f) return false;
    int got = fscanf(f, "%lf", &v);
    fclose(f);
    return got == 1;
}

int main(int argc, char **argv) {
    if (argc < 4) return 1;
    double sol, ref;
    if (!read_num(argv[2], sol) || !std::isfinite(sol) || sol < 0) {
        fprintf(stderr, "no valid number in the solution output\n");
        return 1;
    }
    if (read_num(argv[3], ref)) {
        double err = fabs(sol - ref);
        if (err > 1e-6 && err > 1e-6 * fabs(ref)) {
            fprintf(stderr, "expected %.9f, got %.9f\n", ref, sol);
            return 1;
        }
        return 0;
    }
    FILE *in = fopen(argv[1], "r");
    int n;
    if (!in || fscanf(in, "%d", &n) != 1) return 1;
    vector<double> x(n), y(n);
    for (int i = 0; i < n; ++i)
        if (fscanf(in, "%lf %lf", &x[i], &y[i]) != 2) return 1;
    fclose(in);
    double diam = 0;
    for (int i = 0; i < n; ++i)
        for (int j = i + 1; j < n; ++j) diam = max(diam, hypot(x[i] - x[j], y[i] - y[j]));
    if (sol > diam + 1e-6) {
        fprintf(stderr, "answer %.9f exceeds the largest vertex distance %.9f\n", sol, diam);
        return 1;
    }
    return 0;
}
