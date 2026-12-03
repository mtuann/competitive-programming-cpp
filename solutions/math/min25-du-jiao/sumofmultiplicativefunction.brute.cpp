// Brute force for Sum of Multiplicative Function: a smallest-prime-factor sieve up to the largest N,
// f(i) as the product of f(p^e) = a e + b p over the factorization of i, summed modulo 469762049.
// O(maxN log maxN) per test case: for N up to about 10^6.
#include <cstdio>
#include <vector>
using namespace std;
typedef unsigned long long u64;

int main() {
    const u64 MOD = 469762049;
    int T;
    if (scanf("%d", &T) != 1) return 0;
    vector<long long> N(T);
    vector<u64> A(T), B(T);
    long long mx = 1;
    for (int t = 0; t < T; ++t) {
        if (scanf("%lld %llu %llu", &N[t], &A[t], &B[t]) != 3) return 0;
        if (N[t] > mx) mx = N[t];
    }
    vector<int> spf(mx + 1, 0);
    for (long long i = 2; i <= mx; ++i)
        if (spf[i] == 0)
            for (long long j = i; j <= mx; j += i)
                if (spf[j] == 0) spf[j] = (int)i;
    for (int t = 0; t < T; ++t) {
        u64 s = 0;
        for (long long i = 1; i <= N[t]; ++i) {
            u64 f = 1;
            long long m = i;
            while (m > 1) {
                long long p = spf[m];
                u64 e = 0;
                while (m % p == 0) m /= p, ++e;
                f = f * ((A[t] * e + B[t] * (u64)p) % MOD) % MOD;
            }
            s = (s + f) % MOD;
        }
        printf("%llu\n", s);
    }
    return 0;
}
