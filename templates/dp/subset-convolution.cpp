// Template: subset convolution by ranked zeta transform, modulo 998244353
// Signal: c[S] = sum over T subset of S of a[T] * b[S \ T] (pairs i, j with i & j = 0 and i | j = S).
// Assumes: 0-based vectors indexed by mask, bit 0 least significant; a and b have the same length 2^k;
//          only + - * are used, so MOD may be any modulus below 2^30 (change it, e.g. 1000000009).
// Exposes: subset_convolution(a, b) that returns c.
// Complexity: O(k^2 * 2^k) time, O(k * 2^k) memory (two tables of (k + 1) * 2^k values).
// Main trap: multiplying plain zeta transforms gives the OR convolution, which also counts overlapping pairs;
//            the rank (popcount) dimension is what forces i & j = 0.
// Demo input: none (a = 1 2 3 4, b = 5 6 7 8 are fixed in main).
// Demo output: c = 5 16 22 60.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/dp/fwht-subset-convolution/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/dp/fwht-subset-convolution/subsetconvolution/
#include <cassert>
#include <cstdint>
#include <iostream>
#include <vector>

using namespace std;

static constexpr uint32_t MOD = 998244353;

static inline uint32_t add_mod(uint32_t x, uint32_t y) { x += y; return x >= MOD ? x - MOD : x; }
static inline uint32_t sub_mod(uint32_t x, uint32_t y) { return x >= y ? x - y : x + MOD - y; }

// Zeta over submasks (f[m] becomes the sum of f[s], s subset of m), the same block loop as FWHT.
void zeta(vector<uint32_t>& f) {
    const int n = static_cast<int>(f.size());
    for (int len = 1; len < n; len <<= 1)
        for (int start = 0; start < n; start += 2 * len)
            for (int j = start; j < start + len; ++j) f[j + len] = add_mod(f[j + len], f[j]);
}

// Moebius over submasks: the inverse of zeta.
void mobius(vector<uint32_t>& f) {
    const int n = static_cast<int>(f.size());
    for (int len = 1; len < n; len <<= 1)
        for (int start = 0; start < n; start += 2 * len)
            for (int j = start; j < start + len; ++j) f[j + len] = sub_mod(f[j + len], f[j]);
}

vector<uint32_t> subset_convolution(const vector<uint32_t>& a, const vector<uint32_t>& b) {
    const int n = static_cast<int>(a.size());
    assert(n > 0 && (n & (n - 1)) == 0 && b.size() == a.size());
    int k = 0;
    while ((1 << k) < n) ++k;
    // fa[r][m] = a[m] if popcount(m) == r, else 0: one layer per rank r = 0..k.
    vector<vector<uint32_t>> fa(k + 1, vector<uint32_t>(n, 0)), fb(k + 1, vector<uint32_t>(n, 0));
    for (int m = 0; m < n; ++m) {
        fa[__builtin_popcount(m)][m] = a[m] % MOD;
        fb[__builtin_popcount(m)][m] = b[m] % MOD;
    }
    for (int r = 0; r <= k; ++r) zeta(fa[r]), zeta(fb[r]);
    vector<uint32_t> h(k + 1);
    for (int m = 0; m < n; ++m) {                        // rank product: h[r] = sum fa[i] * fb[r - i]
        const int p = __builtin_popcount(m);             // fa[i][m] = fb[i][m] = 0 for i > p
        for (int r = 0; r <= k; ++r) {
            uint64_t s = 0;
            if (r >= p)                                  // layer r is read back only on masks of popcount r
                for (int i = r - p; i <= p; ++i) {
                    s += 1ULL * fa[i][m] * fb[r - i][m];  // each product < 2^60 (MOD < 2^30)
                    if (s >> 62) s %= MOD;
                }
            h[r] = static_cast<uint32_t>(s % MOD);
        }
        for (int r = 0; r <= k; ++r) fa[r][m] = h[r];     // fa now holds the product layers
    }
    for (int r = 0; r <= k; ++r) mobius(fa[r]);
    vector<uint32_t> c(n);
    for (int m = 0; m < n; ++m) c[m] = fa[__builtin_popcount(m)][m];  // keep rank = popcount only
    return c;
}

int main() {
    vector<uint32_t> a = {1, 2, 3, 4};
    vector<uint32_t> b = {5, 6, 7, 8};
    vector<uint32_t> c = subset_convolution(a, b);
    for (size_t i = 0; i < c.size(); ++i) {
        if (i) cout << ' ';
        cout << c[i];
    }
    cout << '\n';
    return 0;
}
