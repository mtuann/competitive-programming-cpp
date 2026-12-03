// Brute force for SPOJ XMAX XOR Maximization: XOR of every subset (2^n, n small), keep the maximum.
#include <cstdio>
#include <vector>
using namespace std;

int main() {
    int n;
    scanf("%d", &n);
    vector<long long> a(n);
    for (auto &x : a) scanf("%lld", &x);
    long long best = 0;
    for (int s = 0; s < (1 << n); ++s) {
        long long x = 0;
        for (int i = 0; i < n; ++i)
            if (s >> i & 1) x ^= a[i];
        if (x > best) best = x;
    }
    printf("%lld\n", best);
    return 0;
}
