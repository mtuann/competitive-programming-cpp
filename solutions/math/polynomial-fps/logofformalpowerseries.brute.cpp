// Brute force for Log of Formal Power Series: from A B' = A' (B = log A), i b_i = i a_i - sum_(j<i) j b_j a_(i-j), O(N^2).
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
    vector<long long> a(n), b(n, 0);
    for (auto& x : a) cin >> x;
    for (int i = 1; i < n; ++i) {
        long long s = i * a[i] % MOD;
        for (int j = 1; j < i; ++j) s = (s - j * b[j] % MOD * a[i - j]) % MOD;
        b[i] = (s + MOD) % MOD * pw(i, MOD - 2) % MOD;
    }
    for (int i = 0; i < n; ++i) cout << b[i] << (i + 1 < n ? ' ' : '\n');
}
