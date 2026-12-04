// Checker for Makespan: ./check <in> <sol_out> <brute_out>; exit 0 = accept.
// Accepts any schedule that meets the bound. Required: n machine numbers in 1..m, the printed T equals the
// largest load, and 3m * T <= (4m - 1) * OPT (exact integers), where
//   OPT = the brute force's first number when its output is present (small and edge tests), else
//   OPT = max(p_max, ceil(sum / m)), which is a lower bound in general and the exact optimum on every max test
//   (the generator builds them so; see makespan.gen.cpp).
#include <cstdio>
#include <vector>
using namespace std;

int fail(const char* msg) { fprintf(stderr, "WA: %s\n", msg); return 1; }

int main(int argc, char** argv) {
    if (argc < 4) return fail("usage: check <in> <sol_out> <brute_out>");
    FILE* in = fopen(argv[1], "r");
    FILE* so = fopen(argv[2], "r");
    FILE* br = fopen(argv[3], "r");
    if (!in || !so) return fail("cannot open files");
    int n, m;
    if (fscanf(in, "%d %d", &n, &m) != 2) return fail("bad input");
    vector<long long> p(n), load(m, 0);
    long long sum = 0, pmax = 0;
    for (auto& x : p) { if (fscanf(in, "%lld", &x) != 1) return fail("bad input"); sum += x; if (x > pmax) pmax = x; }
    long long t;
    if (fscanf(so, "%lld", &t) != 1) return fail("missing makespan");
    for (int j = 0; j < n; ++j) {
        int k;
        if (fscanf(so, "%d", &k) != 1) return fail("missing machine");
        if (k < 1 || k > m) return fail("machine out of range");
        load[k - 1] += p[j];
    }
    char extra[2];
    if (fscanf(so, "%1s", extra) == 1) return fail("extra output");
    long long real = 0;
    for (auto l : load) if (l > real) real = l;
    if (real != t) return fail("printed makespan is not the largest load");
    long long opt = pmax > (sum + m - 1) / m ? pmax : (sum + m - 1) / m;
    long long exact;
    if (br && fscanf(br, "%lld", &exact) == 1) {
        if (exact < opt) return fail("brute output below the lower bound (bad brute)");
        opt = exact;
    }
    if (t < opt) return fail("makespan below the optimum (impossible)");
    if ((__int128)3 * m * t > (__int128)(4LL * m - 1) * opt) return fail("makespan above (4/3 - 1/(3m)) * OPT");
    return 0;
}
