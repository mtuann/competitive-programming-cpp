// Brute force for Discrete Logarithm Mod: walk X^0, X^1, X^2, ... modulo M and stop at the first value Y.
// The sequence X^K mod M is eventually periodic with a pre-period of at most log2(M) < 31 steps and a
// period of at most M, so K = 0 .. M + 31 sees every value it will ever take. O(M) per case.
#include <cstdio>
int main() {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    while (t--) {
        long long x, y, m;
        scanf("%lld %lld %lld", &x, &y, &m);
        long long cur = 1 % m, ans = -1;  // X^0 = 1, also for X = 0 (0^0 = 1)
        for (long long k = 0; k <= m + 31; ++k) {
            if (cur == y) { ans = k; break; }
            cur = cur * x % m;
        }
        printf("%lld\n", ans);
    }
}
