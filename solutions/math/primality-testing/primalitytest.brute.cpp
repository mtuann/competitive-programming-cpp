// Brute force for Library Checker - Primality Test: trial division by 2, 3 and 6k +- 1 up to sqrt(N).
// O(sqrt N) per query: fine for primes up to about 1e12 and for composites with a small factor.
#include <cstdio>

using u64 = unsigned long long;

bool is_prime_trial(u64 n) {
    if (n < 2) return false;
    if (n < 4) return true;
    if (n % 2 == 0 || n % 3 == 0) return false;
    for (u64 i = 5; i * i <= n; i += 6)
        if (n % i == 0 || n % (i + 2) == 0) return false;
    return true;
}

int main() {
    int q;
    if (scanf("%d", &q) != 1) return 0;
    while (q--) {
        u64 n;
        scanf("%llu", &n);
        puts(is_prime_trial(n) ? "Yes" : "No");
    }
    return 0;
}
