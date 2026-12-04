// Checker for Codeforces 291D Parallel Programming: ./check <in> <sol-out> <brute-out>.
// Reads exactly k lines of n integers c_i in [1, n] (as tokens), runs the k parallel steps a_i = a_i + a_{c_i}
// from a_i = 1 (i < n), a_n = 0, all reads before all writes, and accepts iff a_i = n - i for every i and nothing
// follows the n * k numbers. The brute force's output is not needed (any valid program is accepted).
#include <cstdio>
#include <vector>
using namespace std;

int main(int argc, char** argv) {
    if (argc < 3) return 2;
    FILE* in = fopen(argv[1], "r");
    FILE* out = fopen(argv[2], "r");
    if (!in || !out) return 2;
    int n, k;
    if (fscanf(in, "%d %d", &n, &k) != 2) return 2;
    vector<long long> a(n + 1, 1), b(n + 1);
    a[n] = 0;
    for (int step = 0; step < k; ++step) {
        vector<long long> c(n + 1);
        for (int v = 1; v <= n; ++v) {
            if (fscanf(out, "%lld", &c[v]) != 1) {
                fprintf(stderr, "step %d: missing c_%d\n", step + 1, v);
                return 1;
            }
            if (c[v] < 1 || c[v] > n) {
                fprintf(stderr, "step %d: c_%d = %lld out of [1, %d]\n", step + 1, v, c[v], n);
                return 1;
            }
        }
        for (int v = 1; v <= n; ++v) b[v] = a[v] + a[c[v]];
        a = b;
    }
    long long extra;
    if (fscanf(out, "%lld", &extra) == 1) {
        fprintf(stderr, "more than n * k numbers\n");
        return 1;
    }
    for (int v = 1; v <= n; ++v)
        if (a[v] != n - v) {
            fprintf(stderr, "a_%d = %lld after %d steps, expected %d\n", v, a[v], k, n - v);
            return 1;
        }
    return 0;
}
