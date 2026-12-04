// Checker for the Grover Iteration Planner: ./check <in> <sol-out> <brute-out>.
// Independent of both programs: computes k (the input k, or k_opt = floor(pi / (4 theta)) with k_opt = 0 for
// M = 0 and 1 for M = N/2) and the closed form p = sin^2((2k + 1) theta), sin(theta) = sqrt(M / N), in long double.
// Accepts iff the output is exactly two tokens, the same k, and |p_out - p| <= 1e-6. When <brute-out> is not
// empty its two numbers must pass the same test (so the brute force is checked too).
#include <cmath>
#include <cstdio>
using namespace std;

long double expected_k(long long N, long long M, long long k) {
    if (k != -1) return k;
    if (M == 0) return 0;
    if (2 * M == N) return 1;
    return floorl(acosl(-1.0L) / (4 * asinl(sqrtl((long double)M / N))));
}

bool ok(FILE* f, long long k, long double p, bool may_be_empty) {
    long long ko;
    double po;
    int r = fscanf(f, "%lld %lf", &ko, &po);
    if (r == EOF && may_be_empty) return true;
    if (r != 2 || ko != k || !(fabsl((long double)po - p) <= 1e-6L)) return false;
    char extra[2];
    return fscanf(f, "%1s", extra) != 1;
}

int main(int argc, char** argv) {
    if (argc < 3) return 2;
    FILE* in = fopen(argv[1], "r");
    long long n, M, k;
    if (!in || fscanf(in, "%lld %lld %lld", &n, &M, &k) != 3) return 2;
    const long long N = 1LL << n;
    const long long K = (long long)expected_k(N, M, k);
    const long double s = sinl((long double)(2 * K + 1) * asinl(sqrtl((long double)M / N)));
    const long double p = s * s;
    FILE* out = fopen(argv[2], "r");
    if (!out || !ok(out, K, p, false)) return 1;
    if (argc > 3) {
        FILE* br = fopen(argv[3], "r");
        if (br && !ok(br, K, p, true)) return 1;
    }
    return 0;
}
