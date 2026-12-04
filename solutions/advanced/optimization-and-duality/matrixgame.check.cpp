// Checker for Matrix Game: ./check <in> <sol_out> <brute_out>; exit 0 = accept.
// Accepts any optimal strategies. Required: p and q are probability vectors (entries >= -1e-9, sums within
// 1e-6 of 1), and the strategies certify the printed value v (weak duality):
//   min_j sum_i p_i a_ij >= v - 1e-6   and   max_i sum_j a_ij q_j <= v + 1e-6,
// which forces v to be within 1e-6 of the true value. When the brute output is present (small and edge
// tests), also |v - exact| <= 1e-6.
#include <cmath>
#include <cstdio>
#include <vector>
using namespace std;
using ld = long double;

int fail(const char* msg) { fprintf(stderr, "WA: %s\n", msg); return 1; }

int main(int argc, char** argv) {
    if (argc < 4) return fail("usage: check <in> <sol_out> <brute_out>");
    FILE* in = fopen(argv[1], "r");
    FILE* so = fopen(argv[2], "r");
    FILE* br = fopen(argv[3], "r");
    if (!in || !so) return fail("cannot open files");
    int m, n;
    if (fscanf(in, "%d %d", &m, &n) != 2) return fail("bad input");
    vector<vector<ld>> a(m, vector<ld>(n));
    for (auto& r : a) for (auto& v : r) { long long x; fscanf(in, "%lld", &x); v = (ld)x; }
    ld v;
    vector<ld> p(m), q(n);
    if (fscanf(so, "%Lf", &v) != 1) return fail("missing value");
    for (auto& x : p) if (fscanf(so, "%Lf", &x) != 1) return fail("missing p");
    for (auto& x : q) if (fscanf(so, "%Lf", &x) != 1) return fail("missing q");
    char extra[2];
    if (fscanf(so, "%1s", extra) == 1) return fail("extra output");
    const ld TOL = 1e-6L;
    ld sp = 0, sq = 0;
    for (ld x : p) { if (x < -1e-9L) return fail("negative p"); sp += x; }
    for (ld x : q) { if (x < -1e-9L) return fail("negative q"); sq += x; }
    if (fabsl(sp - 1) > TOL || fabsl(sq - 1) > TOL) return fail("p or q does not sum to 1");
    for (int j = 0; j < n; ++j) {
        ld s = 0;
        for (int i = 0; i < m; ++i) s += p[i] * a[i][j];
        if (s < v - TOL) return fail("p does not guarantee v against some column");
    }
    for (int i = 0; i < m; ++i) {
        ld s = 0;
        for (int j = 0; j < n; ++j) s += a[i][j] * q[j];
        if (s > v + TOL) return fail("q concedes more than v against some row");
    }
    ld exact;
    if (br && fscanf(br, "%Lf", &exact) == 1 && fabsl(exact - v) > TOL) return fail("value differs from the exact value");
    return 0;
}
