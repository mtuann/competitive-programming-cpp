// Brute force for Kth term of Linearly Recurrent Sequence: x^k modulo the characteristic polynomial by
// square-and-multiply with schoolbook products (Kitamasa), O(d^2 log k); a different method from Bostan-Mori.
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
    int d;
    long long k;
    cin >> d >> k;
    vector<long long> a(d), c(d);
    for (auto& x : a) cin >> x;
    for (auto& x : c) cin >> x;
    auto mulmod = [&](const vector<long long>& x, const vector<long long>& y) {
        vector<long long> z(2 * d - 1, 0);
        for (int i = 0; i < d; ++i)
            for (int j = 0; j < d; ++j) z[i + j] = (z[i + j] + x[i] * y[j]) % MOD;
        for (int i = 2 * d - 2; i >= d; --i)                           // x^d = c_1 x^(d-1) + ... + c_d
            for (int j = 1; j <= d; ++j) z[i - j] = (z[i - j] + z[i] * c[j - 1]) % MOD;
        z.resize(d);
        return z;
    };
    vector<long long> r(d, 0), base(d, 0);
    r[0] = 1;
    if (d == 1) base[0] = c[0];
    else base[1] = 1;
    for (; k > 0; k >>= 1, base = mulmod(base, base))
        if (k & 1) r = mulmod(r, base);
    long long s = 0;
    for (int i = 0; i < d; ++i) s = (s + r[i] * a[i]) % MOD;
    cout << s << '\n';
    (void)pw;
}
