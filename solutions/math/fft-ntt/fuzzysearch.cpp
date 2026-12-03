// Problem: 528D - Fuzzy Search
// Judge: Codeforces
// Source URL: https://codeforces.com/problemset/problem/528/D
// Limits: 1 <= |T| <= |S| <= 200000, 0 <= k <= 200000, letters A, C, G, T; 3 s, 256 MB.
// Topic: FFT / NTT, matching by counting per letter (correlation with the reversed pattern)
// Idea: for each letter c, near_c[p] = 1 if some S[q] = c with |p - q| <= k (difference array).
//   Position i (0-based) is an occurrence iff sum_c sum_j near_c[i + j] * [T[j] = c] = |T|.
//   For one letter that sum is coefficient i + |T| - 1 of near_c * reverse([T = c]): 4 products,
//   added in the frequency domain, so 8 forward NTTs and 1 inverse NTT. Every count is <= |T| <
//   998244353, so the modular result is the exact count.

#include <iostream>
#include <string>
#include <vector>

using namespace std;

static constexpr int MOD = 998244353;

static long long mod_pow(long long a, long long e) {
    long long r = 1;
    for (a %= MOD; e > 0; e >>= 1, a = a * a % MOD)
        if (e & 1) r = r * a % MOD;
    return r;
}

static void ntt(vector<long long>& a, bool invert) {
    int n = static_cast<int>(a.size());
    for (int i = 1, j = 0; i < n; ++i) {
        int bit = n >> 1;
        for (; j & bit; bit >>= 1) j ^= bit;
        j ^= bit;
        if (i < j) swap(a[i], a[j]);
    }
    for (int len = 2; len <= n; len <<= 1) {
        long long wlen = mod_pow(3, (MOD - 1) / len);
        if (invert) wlen = mod_pow(wlen, MOD - 2);
        for (int i = 0; i < n; i += len) {
            long long w = 1;
            for (int j = 0; j < len / 2; ++j, w = w * wlen % MOD) {
                long long u = a[i + j], v = a[i + j + len / 2] * w % MOD;
                a[i + j] = u + v < MOD ? u + v : u + v - MOD;
                a[i + j + len / 2] = u - v >= 0 ? u - v : u - v + MOD;
            }
        }
    }
    if (invert) {
        long long inv_n = mod_pow(n, MOD - 2);
        for (long long& x : a) x = x * inv_n % MOD;
    }
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m, k;
    string s, t;
    cin >> n >> m >> k >> s >> t;

    int size = 1;
    while (size < n + m - 1) size <<= 1;
    vector<long long> total(size, 0);
    for (char c : string("ACGT")) {
        vector<int> diff(n + 1, 0);  // near[p] = 1 iff some q with s[q] = c lies in [p - k, p + k]
        for (int q = 0; q < n; ++q)
            if (s[q] == c) {
                diff[max(0, q - k)]++;
                diff[min(n, q + k + 1)]--;
            }
        vector<long long> near(size, 0), pat(size, 0);
        for (int p = 0, run = 0; p < n; ++p) {
            run += diff[p];
            near[p] = run > 0;
        }
        for (int j = 0; j < m; ++j) pat[j] = t[m - 1 - j] == c;  // reversed indicator of T
        ntt(near, false);
        ntt(pat, false);
        for (int i = 0; i < size; ++i) total[i] = (total[i] + near[i] * pat[i]) % MOD;
    }
    ntt(total, true);

    int answer = 0;
    for (int i = 0; i + m <= n; ++i)
        if (total[i + m - 1] == m) ++answer;
    cout << answer << '\n';
    return 0;
}
