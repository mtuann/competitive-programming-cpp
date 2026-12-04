// Brute force for Kattis Nim Cheater: for every set U of unchanged heaps (|U| >= 2), count the
// tuples of the other heaps with b_i <= a_i - 1 whose XOR equals the XOR of U. The last other heap
// is determined; the earlier ones are enumerated, so it needs a small product of their sizes.
// Exact count in unsigned 128-bit, reduced modulo 1e9+7 at the end.
#include <cstdio>
#include <cstdlib>
#include <vector>
using namespace std;

int n;
vector<long long> a;
unsigned __int128 total = 0;

void rec(const vector<int> &rest, size_t idx, long long acc, long long target) {
    if (idx + 1 == rest.size()) {
        long long need = target ^ acc;
        if (need <= a[rest[idx]] - 1) ++total;
        return;
    }
    for (long long v = 0; v <= a[rest[idx]] - 1; ++v) rec(rest, idx + 1, acc ^ v, target);
}

int main() {
    if (scanf("%d", &n) != 1) return 1;
    a.resize(n);
    for (auto &x : a) scanf("%lld", &x);
    for (int u = 0; u < (1 << n); ++u) {
        if (__builtin_popcount(u) < 2) continue;
        long long target = 0;
        vector<int> rest;
        for (int i = 0; i < n; ++i) {
            if (u >> i & 1) target ^= a[i];
            else rest.push_back(i);
        }
        if (rest.empty()) {
            if (target == 0) ++total;
            continue;
        }
        double work = 1;
        for (size_t j = 0; j + 1 < rest.size(); ++j) work *= (double)a[rest[j]];
        if (work > 2e7) { fprintf(stderr, "brute: input too large\n"); return 2; }
        rec(rest, 0, 0, target);
    }
    printf("%lld\n", (long long)(total % 1000000007ULL));
    return 0;
}
