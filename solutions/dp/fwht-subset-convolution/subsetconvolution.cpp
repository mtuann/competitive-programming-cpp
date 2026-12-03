// Problem: Subset Convolution
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/subset_convolution
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/dp/fwht-subset-convolution/subsetconvolution/
// Limits: 0 <= N <= 20, 0 <= a_i, b_i < 998244353, 10 s. Arrays are 0-based, indexed by mask.
// Method: subset_convolution from templates/dp/subset-convolution.cpp (ranked zeta, O(N^2 2^N)).

#include <cassert>
#include <cstdint>
#include <cstdio>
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

// Fast input: 2 * 2^20 numbers are about 20 MB; plain cin needs about 2 s of that on some systems.
static char buf[1 << 16];
static size_t buf_len = 0, buf_pos = 0;
static inline int read_char() {
    if (buf_pos == buf_len) {
        buf_len = fread(buf, 1, sizeof(buf), stdin);
        buf_pos = 0;
        if (buf_len == 0) return -1;
    }
    return buf[buf_pos++];
}
static inline uint32_t read_u32() {
    int c = read_char();
    while (c != -1 && (c < '0' || c > '9')) c = read_char();
    uint32_t x = 0;
    for (; c >= '0' && c <= '9'; c = read_char()) x = x * 10 + static_cast<uint32_t>(c - '0');
    return x;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    const int N = static_cast<int>(read_u32());
    const int n = 1 << N;
    vector<uint32_t> a(n), b(n);
    for (auto& x : a) x = read_u32();
    for (auto& x : b) x = read_u32();

    vector<uint32_t> c = subset_convolution(a, b);
    for (int i = 0; i < n; ++i) cout << c[i] << (i + 1 == n ? '\n' : ' ');
    return 0;
}
