// Brute force for Inv of Formal Power Series: b_0 = 1 / a_0, b_i = -b_0 (a_1 b_(i-1) + ... + a_i b_0), O(N^2).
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
    vector<long long> a(n), b(n);
    for (auto& x : a) cin >> x;
    long long b0 = pw(a[0], MOD - 2);
    for (int i = 0; i < n; ++i) {
        long long s = i == 0 ? 1 : 0;
        for (int j = 1; j <= i; ++j) s = (s - a[j] * b[i - j]) % MOD;
        b[i] = (s + MOD) % MOD * b0 % MOD;
    }
    for (int i = 0; i < n; ++i) cout << b[i] << (i + 1 < n ? ' ' : '\n');
}
