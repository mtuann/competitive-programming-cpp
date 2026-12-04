// Checker for Codeforces 106E - Space Rescuers: ./check <in> <sol-out> <brute-out>; exit 0 = accepted.
// Any center is accepted when its largest distance R to a point is within 1e-6 (absolute or relative) of the
// optimum. With a brute output (exact smallest enclosing ball): |R - R_brute| <= 1e-6 * max(1, R_brute).
// Max tests (empty brute output): R must not exceed the radius reached by 2e5 rounds of the Badoiu-Clarkson
// iteration (an upper bound on the optimum) by more than 1e-6 * max(1, it): a sanity check against gross errors.
#include <cmath>
#include <cstdio>
#include <vector>
using namespace std;

int n;
vector<double> X, Y, Z;
double R(double x, double y, double z) {
    double r = 0;
    for (int i = 0; i < n; ++i) r = fmax(r, sqrt((x - X[i]) * (x - X[i]) + (y - Y[i]) * (y - Y[i]) + (z - Z[i]) * (z - Z[i])));
    return r;
}
int fail(const char* why) { fprintf(stderr, "WA: %s\n", why); return 1; }

int main(int argc, char** argv) {
    if (argc < 4) return fail("usage: check <in> <sol-out> <brute-out>");
    FILE* in = fopen(argv[1], "r");
    if (!in || fscanf(in, "%d", &n) != 1) return fail("cannot read input");
    X.resize(n), Y.resize(n), Z.resize(n);
    for (int i = 0; i < n; ++i) fscanf(in, "%lf %lf %lf", &X[i], &Y[i], &Z[i]);
    FILE* so = fopen(argv[2], "r");
    double x, y, z;
    if (!so || fscanf(so, "%lf %lf %lf", &x, &y, &z) != 3) return fail("cannot read three numbers");
    if (!isfinite(x) || !isfinite(y) || !isfinite(z)) return fail("not finite");
    double rs = R(x, y, z);
    FILE* br = fopen(argv[3], "r");
    double bx, by, bz;
    if (br && fscanf(br, "%lf %lf %lf", &bx, &by, &bz) == 3) {
        double rb = R(bx, by, bz);
        if (fabs(rs - rb) > 1e-6 * fmax(1.0, rb)) {
            fprintf(stderr, "WA: radius %.10f, optimum %.10f\n", rs, rb);
            return 1;
        }
        return 0;
    }
    double cx = X[0], cy = Y[0], cz = Z[0];
    for (int i = 1; i < 200000; ++i) {
        int far = 0;
        double best = -1;
        for (int q = 0; q < n; ++q) {
            double d = (cx - X[q]) * (cx - X[q]) + (cy - Y[q]) * (cy - Y[q]) + (cz - Z[q]) * (cz - Z[q]);
            if (d > best) best = d, far = q;
        }
        double t = 1.0 / (i + 1);
        cx += t * (X[far] - cx), cy += t * (Y[far] - cy), cz += t * (Z[far] - cz);
    }
    double ub = R(cx, cy, cz);
    if (rs > ub + 1e-6 * fmax(1.0, ub)) {
        fprintf(stderr, "WA: radius %.10f above the Badoiu-Clarkson bound %.10f\n", rs, ub);
        return 1;
    }
    return 0;
}
