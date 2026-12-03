// Problem: ABC212 H - Nim Counting
// Judge: AtCoder
// Source URL: https://atcoder.jp/contests/abc212/tasks/abc212_h
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/dp/fwht-subset-convolution/nimcounting/
// Limits: 1 <= N <= 2 * 10^5, 1 <= K < 2^16, 1 <= A_i < 2^16 distinct, 2 s.
// Method: the first player wins iff the xor of the heaps is nonzero. With f = indicator of {A_i} on 16 bits,
//         the number of length-m sequences with xor x is the m-fold xor convolution f^(*m)[x]. In the Walsh-Hadamard
//         basis that is F_u^m, so sum over m = 1..N is a geometric series per u; one inverse transform gives
//         g[x] = number of sequences (any length 1..N) with xor x, and the answer is the total minus g[0].

#include <cstdint>
#include <iostream>
#include <vector>

using namespace std;

static constexpr uint64_t MOD = 998244353;

uint64_t power(uint64_t b, uint64_t e) {
    uint64_t r = 1;
    for (b %= MOD; e > 0; e >>= 1, b = b * b % MOD)
        if (e & 1) r = r * b % MOD;
    return r;
}

void fwht_xor(vector<uint64_t>& a, bool inverse) {
    const int n = static_cast<int>(a.size());
    for (int len = 1; len < n; len <<= 1)
        for (int start = 0; start < n; start += 2 * len)
            for (int j = start; j < start + len; ++j) {
                uint64_t x = a[j], y = a[j + len];
                a[j] = (x + y) % MOD;
                a[j + len] = (x + MOD - y) % MOD;
            }
    if (inverse) {
        uint64_t inv_n = power(n, MOD - 2);
        for (auto& x : a) x = x * inv_n % MOD;
    }
}

// t + t^2 + ... + t^N modulo MOD.
uint64_t geometric(uint64_t t, uint64_t N) {
    if (t == 1) return N % MOD;                       // the ratio 1 has no inverse of t - 1
    return t * (power(t, N) + MOD - 1) % MOD * power(t + MOD - 1, MOD - 2) % MOD;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    uint64_t N;
    int K;
    cin >> N >> K;
    const int n = 1 << 16;
    vector<uint64_t> f(n, 0);
    for (int i = 0; i < K; ++i) {
        int a;
        cin >> a;
        f[a] = 1;
    }
    fwht_xor(f, false);
    for (auto& t : f) t = geometric(t, N);
    fwht_xor(f, true);
    uint64_t total = geometric(static_cast<uint64_t>(K), N);  // K + K^2 + ... + K^N
    cout << (total + MOD - f[0]) % MOD << '\n';
    return 0;
}
