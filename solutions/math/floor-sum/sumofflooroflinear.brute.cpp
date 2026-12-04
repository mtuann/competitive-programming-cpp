// Brute force for Sum of Floor of Linear: add floor((A*i + B) / M) for i = 0..N-1 one by one (O(N) per case).
#include <cstdio>
int main() {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    while (t--) {
        long long n, m, a, b, s = 0;
        scanf("%lld %lld %lld %lld", &n, &m, &a, &b);
        for (long long i = 0; i < n; ++i) s += (a * i + b) / m;
        printf("%lld\n", s);
    }
    return 0;
}
