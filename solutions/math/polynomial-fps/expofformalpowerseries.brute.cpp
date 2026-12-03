// Brute force for Exp of Formal Power Series: from G' = A' G (G = exp A), i g_i = sum_(j<=i) j a_j g_(i-j), O(N^2).
#include <iostream>
#include <vector>

using namespace std;

static const long long MOD = 998244353;
static long long pw(long long b, long long e) {
    long long r = 1;
    b %= MOD;
    for (; e > 0; e >>= 1, b = b * b % MOD)
        if (e & 1) r = r * b % MOD;
    return r;
}

int main() {
    int n;
    cin >> n;
    vector<long long> a(n), g(n, 0);
    for (auto& x : a) cin >> x;
    g[0] = 1;
    for (int i = 1; i < n; ++i) {
        long long s = 0;
        for (int j = 1; j <= i; ++j) s = (s + j * a[j] % MOD * g[i - j]) % MOD;
        g[i] = s * pw(i, MOD - 2) % MOD;
    }
    for (int i = 0; i < n; ++i) cout << g[i] << (i + 1 < n ? ' ' : '\n');
}
