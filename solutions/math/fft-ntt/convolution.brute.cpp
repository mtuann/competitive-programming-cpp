// Brute force for Convolution (AtCoder practice2_f / Library Checker convolution_mod):
// the schoolbook product c_k = sum a_i b_{k-i} modulo 998244353, O(N M).
#include <cstdio>
#include <vector>
using namespace std;
int main() {
    const long long MOD = 998244353;
    int n, m;
    if (scanf("%d %d", &n, &m) != 2) return 0;
    vector<long long> a(n), b(m), c(n + m - 1, 0);
    for (auto& x : a) scanf("%lld", &x);
    for (auto& x : b) scanf("%lld", &x);
    for (int i = 0; i < n; ++i)
        for (int j = 0; j < m; ++j) c[i + j] = (c[i + j] + a[i] * b[j]) % MOD;
    for (int k = 0; k < n + m - 1; ++k) printf("%lld%c", c[k], k + 1 == n + m - 1 ? '\n' : ' ');
}
