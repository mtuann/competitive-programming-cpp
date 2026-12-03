// Brute force for Polynomial Taylor Shift: expand every a_i (x + c)^i with Pascal's triangle, O(N^2).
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
    long long c;
    cin >> n >> c;
    vector<long long> a(n), b(n, 0), row = {1};                       // row = coefficients of (x + c)^i
    for (auto& x : a) cin >> x;
    for (int i = 0; i < n; ++i) {
        for (int j = 0; j <= i; ++j) b[j] = (b[j] + a[i] * row[j]) % MOD;
        vector<long long> next(i + 2, 0);                             // (x + c)^(i+1) = (x + c)^i (x + c)
        for (int j = 0; j <= i; ++j) {
            next[j + 1] = (next[j + 1] + row[j]) % MOD;
            next[j] = (next[j] + row[j] * c) % MOD;
        }
        row = next;
    }
    for (int i = 0; i < n; ++i) cout << b[i] << (i + 1 < n ? ' ' : '\n');
    (void)pw;
}
