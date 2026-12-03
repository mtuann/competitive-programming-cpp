// Brute force for Pow of Formal Power Series: binary exponentiation with schoolbook products truncated to N terms, O(N^2 log M).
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

static vector<long long> mul(const vector<long long>& x, const vector<long long>& y, int n) {
    vector<long long> z(n, 0);
    for (int i = 0; i < n; ++i)
        if (x[i])
            for (int j = 0; i + j < n; ++j) z[i + j] = (z[i + j] + x[i] * y[j]) % MOD;
    return z;
}

int main() {
    int n;
    long long m;
    cin >> n >> m;
    vector<long long> a(n), r(n, 0);
    for (auto& x : a) cin >> x;
    r[0] = 1;
    for (; m > 0; m >>= 1, a = mul(a, a, n))
        if (m & 1) r = mul(r, a, n);
    for (int i = 0; i < n; ++i) cout << r[i] << (i + 1 < n ? ' ' : '\n');
    (void)pw;
}
