// Problem: Lucky Tickets (Codeforces 1096G)
// Judge: Codeforces
// Source URL: https://codeforces.com/problemset/problem/1096/G
// Topic: Polynomial / formal power series (https://mtuann.github.io/competitive-programming-cpp/topics/math/polynomial-fps/)
// Idea: half-tickets of n/2 digits with digit sum s are the coefficients of D(x)^(n/2), D = sum x^(d_i); the answer is the sum of their squares. Raise the NTT values of D to the power n/2 pointwise (length >= 9 n/2 + 1), no Newton needed.
// Code: templates/math/ntt.cpp unchanged (ntt, mod_pow), then main.

#include <iostream>
#include <vector>

using namespace std;

static constexpr int MOD = 998244353;
static constexpr int PRIMITIVE_ROOT = 3;

static int mod_pow(int a, long long e) {
    long long result = 1;
    long long base = a;
    while (e > 0) {
        if (e & 1LL) result = result * base % MOD;
        base = base * base % MOD;
        e >>= 1LL;
    }
    return static_cast<int>(result);
}

static void ntt(vector<int>& a, bool invert) {
    int n = static_cast<int>(a.size());

    for (int i = 1, j = 0; i < n; ++i) {
        int bit = n >> 1;
        for (; j & bit; bit >>= 1) j ^= bit;
        j ^= bit;
        if (i < j) swap(a[i], a[j]);
    }

    for (int len = 2; len <= n; len <<= 1) {
        int wlen = mod_pow(PRIMITIVE_ROOT, (MOD - 1) / len);
        if (invert) wlen = mod_pow(wlen, MOD - 2);

        for (int i = 0; i < n; i += len) {
            long long w = 1;
            for (int j = 0; j < len / 2; ++j) {
                int u = a[i + j];
                int v = static_cast<int>(a[i + j + len / 2] * w % MOD);
                a[i + j] = u + v;
                if (a[i + j] >= MOD) a[i + j] -= MOD;
                a[i + j + len / 2] = u - v;
                if (a[i + j + len / 2] < 0) a[i + j + len / 2] += MOD;
                w = w * wlen % MOD;
            }
        }
    }

    if (invert) {
        int inv_n = mod_pow(n, MOD - 2);
        for (int& x : a) x = static_cast<int>(1LL * x * inv_n % MOD);
    }
}

static vector<int> convolution(vector<int> a, vector<int> b) {
    int result_size = static_cast<int>(a.size() + b.size() - 1);
    int n = 1;
    while (n < result_size) n <<= 1;
    a.resize(n);
    b.resize(n);

    ntt(a, false);
    ntt(b, false);
    for (int i = 0; i < n; ++i) {
        a[i] = static_cast<int>(1LL * a[i] * b[i] % MOD);
    }
    ntt(a, true);
    a.resize(result_size);
    return a;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, k;
    cin >> n >> k;
    int half = n / 2, len = 9 * half + 1;                          // degree of D^half is at most 9 half
    int sz = 1;
    while (sz < len) sz <<= 1;
    vector<int> d(sz, 0);
    for (int i = 0; i < k; ++i) {
        int digit;
        cin >> digit;
        d[digit] = 1;
    }
    ntt(d, false);
    for (int& v : d) v = mod_pow(v, half);                         // values of D^half at the roots
    ntt(d, true);
    long long ans = 0;
    for (int s = 0; s < len; ++s) ans = (ans + 1LL * d[s] * d[s]) % MOD;
    cout << ans << '\n';
    return 0;
}
