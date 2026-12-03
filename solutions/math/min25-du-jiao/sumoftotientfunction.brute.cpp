// Brute force for Sum of Totient Function: phi(i) for every i <= n by the sieve phi[j] -= phi[j] / p,
// then the prefix sum modulo 998244353. O(n log log n) time and 4n bytes: for n up to about 2e7.
#include <cstdio>
#include <vector>
using namespace std;

int main() {
    long long n;
    if (scanf("%lld", &n) != 1) return 0;
    vector<int> phi(n + 1);
    for (long long i = 0; i <= n; ++i) phi[i] = (int)i;
    for (long long p = 2; p <= n; ++p)
        if (phi[p] == p)  // p is prime: no smaller prime has touched it
            for (long long j = p; j <= n; j += p) phi[j] -= phi[j] / p;
    long long s = 0;
    for (long long i = 1; i <= n; ++i) s = (s + phi[i]) % 998244353;
    printf("%lld\n", s);
    return 0;
}
