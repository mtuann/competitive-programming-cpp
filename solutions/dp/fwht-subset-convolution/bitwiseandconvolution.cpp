// Problem: Bitwise AND Convolution
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/bitwise_and_convolution
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/dp/fwht-subset-convolution/bitwiseandconvolution/
// Limits: 0 <= N <= 20, 0 <= a_i, b_i < 998244353, 5 s. Arrays are 0-based, indexed by mask.
// Method: superset zeta (sum over supersets) of a and b, pointwise product, superset Moebius.
//         i & j is a superset of m exactly when i and j both are, so the zeta of c is the product.

#include <cstdint>
#include <cstdio>
#include <iostream>
#include <vector>

using namespace std;

static constexpr uint32_t MOD = 998244353;

// f[m] becomes the sum of f[s] over supersets s of m (inverse = true: undo it).
void superset_zeta(vector<uint32_t>& f, bool inverse) {
    const int n = static_cast<int>(f.size());
    for (int len = 1; len < n; len <<= 1)
        for (int start = 0; start < n; start += 2 * len)
            for (int j = start; j < start + len; ++j) {
                uint32_t& lo = f[j];
                uint32_t hi = f[j + len];  // j + len = j with the bit set: a superset of j
                if (!inverse) lo = lo + hi >= MOD ? lo + hi - MOD : lo + hi;
                else lo = lo >= hi ? lo - hi : lo + MOD - hi;
            }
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

    superset_zeta(a, false);
    superset_zeta(b, false);
    for (int i = 0; i < n; ++i) a[i] = static_cast<uint32_t>(1ULL * a[i] * b[i] % MOD);
    superset_zeta(a, true);

    for (int i = 0; i < n; ++i) cout << a[i] << (i + 1 == n ? '\n' : ' ');
    return 0;
}
