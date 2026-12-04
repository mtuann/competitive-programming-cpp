// Brute force for Min of Mod of Linear: try every x = 0..N-1 (O(N) per case; stops early at 0).
#include <cstdio>
int main() {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    while (t--) {
        long long n, m, a, b, best;
        scanf("%lld %lld %lld %lld", &n, &m, &a, &b);
        best = m;
        for (long long x = 0; x < n && best > 0; ++x) {
            long long r = (a * x + b) % m;
            if (r < best) best = r;
        }
        printf("%lld\n", best);
    }
    return 0;
}
