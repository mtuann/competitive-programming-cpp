// Template: convolution modulo any m (10^9 + 7 and friends) by three NTT primes and Garner's algorithm
// Signal: a polynomial product or pair-count convolution asked "modulo 10^9 + 7" (no 2^k root of unity), or exact
//         coefficients up to about 10^25 (counts that overflow 64 bits).
// Assumes: coefficient vectors are 0-based (a[i] is the coefficient of x^i), both non-empty, entries in [0, m);
//          1 <= m < 2^31; |a| + |b| - 1 <= 2^23 (the smallest power of two in p - 1 among the three primes);
//          min(|a|, |b|) * (m - 1)^2 < P1 * P2 * P3 ~ 7.9 * 10^25, which holds for every m < 2^31 at these lengths.
// Exposes: ntt_mod<P>(a, invert), convolution_mod_p<P>(a, b), convolution_mod(a, b, m) -> vector<long long>.
// Complexity: 9 transforms of size N (the smallest power of two >= |a| + |b| - 1): O(N log N) time, about 3x one NTT
//             convolution; O(N) memory (six vectors of N ints).
// Main trap: Garner done in floating point, or residues combined modulo m before the true coefficient is rebuilt,
//            gives wrong digits. (m < 2^31 is a safe assumption; the bound itself holds up to m ~ 4.3e9.)
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/fft-ntt/

#include <iostream>
#include <vector>

using namespace std;

template <int P>
static long long pw(long long a, long long e) {
    long long r = 1;
    a %= P;
    for (; e > 0; e >>= 1, a = a * a % P)
        if (e & 1) r = r * a % P;
    return r;
}

// In-place NTT modulo the prime P = c * 2^k + 1 with primitive root 3.
template <int P>
static void ntt_mod(vector<int>& a, bool invert) {
    int n = (int)a.size();
    for (int i = 1, j = 0; i < n; ++i) {
        int bit = n >> 1;
        for (; j & bit; bit >>= 1) j ^= bit;
        j ^= bit;
        if (i < j) swap(a[i], a[j]);
    }
    vector<int> w(n / 2 + 1, 1);  // w[j] = wlen^j in the current stage
    for (int len = 2; len <= n; len <<= 1) {
        long long wlen = pw<P>(3, (P - 1) / len);
        if (invert) wlen = pw<P>(wlen, P - 2);
        for (int j = 1; j < len / 2; ++j) w[j] = (int)(w[j - 1] * wlen % P);
        for (int i = 0; i < n; i += len) {
            for (int j = 0; j < len / 2; ++j) {
                int u = a[i + j], v = (int)(1LL * a[i + j + len / 2] * w[j] % P);
                a[i + j] = u + v >= P ? u + v - P : u + v;
                a[i + j + len / 2] = u - v < 0 ? u - v + P : u - v;
            }
        }
    }
    if (invert) {
        long long inv_n = pw<P>(n, P - 2);
        for (int& x : a) x = (int)(x * inv_n % P);
    }
}

// a * b modulo the NTT prime P (inputs may be up to 2^31: they are reduced first).
template <int P>
static vector<int> convolution_mod_p(const vector<long long>& a, const vector<long long>& b) {
    int need = (int)(a.size() + b.size() - 1), n = 1;
    while (n < need) n <<= 1;
    vector<int> fa(n), fb(n);
    for (size_t i = 0; i < a.size(); ++i) fa[i] = (int)(a[i] % P);
    for (size_t i = 0; i < b.size(); ++i) fb[i] = (int)(b[i] % P);
    ntt_mod<P>(fa, false);
    ntt_mod<P>(fb, false);
    for (int i = 0; i < n; ++i) fa[i] = (int)(1LL * fa[i] * fb[i] % P);
    ntt_mod<P>(fa, true);
    fa.resize(need);
    return fa;
}

static constexpr int P1 = 998244353;   // 119 * 2^23 + 1
static constexpr int P2 = 167772161;   //   5 * 2^25 + 1
static constexpr int P3 = 469762049;   //   7 * 2^26 + 1

// a * b modulo any 1 <= m < 2^31. Each true coefficient x < P1 P2 P3 is rebuilt from x mod P1, P2, P3 by Garner:
// x = r1 + P1 * t2 + P1 * P2 * t3 with 0 <= t2 < P2, 0 <= t3 < P3, then reduced modulo m.
static vector<long long> convolution_mod(const vector<long long>& a, const vector<long long>& b, long long m) {
    vector<int> c1 = convolution_mod_p<P1>(a, b), c2 = convolution_mod_p<P2>(a, b), c3 = convolution_mod_p<P3>(a, b);
    const long long inv_p1_mod_p2 = pw<P2>(P1, P2 - 2);
    const long long inv_p1p2_mod_p3 = pw<P3>(1LL * P1 % P3 * P2 % P3, P3 - 2);
    const long long p1_mod_m = P1 % m, p1p2_mod_m = 1LL * P1 % m * (P2 % m) % m;
    vector<long long> c(c1.size());
    for (size_t i = 0; i < c.size(); ++i) {
        long long r1 = c1[i], r2 = c2[i], r3 = c3[i];
        long long t2 = (r2 - r1 % P2 + P2) % P2 * inv_p1_mod_p2 % P2;            // x = r1 + P1 t2 (mod P1 P2)
        long long x12_mod_p3 = (r1 + 1LL * P1 % P3 * t2) % P3;                    // r1 + P1 t2 reduced mod P3
        long long t3 = (r3 - x12_mod_p3 + P3) % P3 * inv_p1p2_mod_p3 % P3;
        c[i] = (r1 % m + p1_mod_m * t2 % m + p1p2_mod_m * t3 % m) % m;
    }
    return c;
}

int main() {
    // (1 + 2x + 3x^2)(4 + 5x) = 4 + 13x + 22x^2 + 15x^3; and (10^9 + 6)^2 = 1 mod 10^9 + 7
    for (long long x : convolution_mod({1, 2, 3}, {4, 5}, 1000000007)) cout << x << ' ';
    cout << convolution_mod({1000000006}, {1000000006}, 1000000007)[0] << '\n';
    return 0;
}
