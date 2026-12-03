// Brute force for Polynomial Interpolation: Lagrange basis polynomials multiplied out one factor at a time, O(N^2) per
// basis polynomial, O(N^3) in total (small inputs only).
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
    vector<long long> x(n), y(n), res(n, 0);
    for (auto& v : x) cin >> v;
    for (auto& v : y) cin >> v;
    for (int i = 0; i < n; ++i) {
        vector<long long> basis = {1};
        long long denom = 1;
        for (int j = 0; j < n; ++j) {
            if (j == i) continue;
            vector<long long> nb(basis.size() + 1, 0);
            for (size_t k = 0; k < basis.size(); ++k) {
                nb[k + 1] = (nb[k + 1] + basis[k]) % MOD;
                nb[k] = (nb[k] + basis[k] * (MOD - x[j])) % MOD;
            }
            basis = nb;
            denom = denom * ((x[i] - x[j] + MOD) % MOD) % MOD;
        }
        long long coef = y[i] * pw(denom, MOD - 2) % MOD;
        for (int k = 0; k < n; ++k) res[k] = (res[k] + basis[k] * coef) % MOD;
    }
    for (int i = 0; i < n; ++i) cout << res[i] << (i + 1 < n ? ' ' : '\n');
}
