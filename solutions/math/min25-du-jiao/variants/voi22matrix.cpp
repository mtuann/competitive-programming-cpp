// Problem: VOI 2022 Bài 6 - Xây dựng ma trận (Building a Matrix)
// Judge: VNOJ (voi22_matrix)
// Source URL: https://oj.vnoi.info/problem/voi22_matrix
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/min25-du-jiao/voi22matrix/
// Approach: Meissel-Lehmer route. The matrix is A[i][j] = (g(i) xor g(j)) + 1 with g(1) = 0 and g(x) = k when the
//           smallest prime factor of x is the k-th prime (see the main solution). Per dimension n:
//             * a prime p_k <= sqrt(n) is the smallest prime factor of exactly phi(n / p_k, k - 1) numbers x <= n
//               (x = p_k * y, y without prime factors below p_k; phi counts y = 1, that is p_k itself);
//             * a prime p_k > sqrt(n) is the smallest prime factor of p_k only: indices pi(sqrt n) + 1 .. pi(n).
//           pi(n) and phi come from templates/math/meissel-lehmer.cpp (count() and phi(x, a)), unchanged.
//           Then S = m n + sum over bits b of 2^b (R1_b C0_b + R0_b C1_b), as in the main solution.
// I/O: the statement names MATRIX.INP / MATRIX.OUT; this reads them when MATRIX.INP exists, else stdin/stdout.

#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <iostream>
#include <vector>

using namespace std;

const long long MOD = 1000000007LL;
const int BITS = 27;  // g(x) <= pi(1e9) = 50847534 < 2^26

// ---- templates/math/meissel-lehmer.cpp (unchanged, without its demo main) ----
long long isqrt_ll2(long long n) {
    long long r = (long long)sqrtl((long double)n);
    while (r > 0 && r * r > n) --r;
    while ((r + 1) * (r + 1) <= n) ++r;
    return r;
}

long long icbrt_ll(long long n) {
    long long r = (long long)cbrtl((long double)n);
    while (r > 0 && r * r * r > n) --r;
    while ((r + 1) * (r + 1) * (r + 1) <= n) ++r;
    return r;
}

struct MeisselLehmer {
    static const int SA = 6;              // phi(x, a) for a <= 6 from one table: 2 * 3 * 5 * 7 * 11 * 13 = 30030
    static const int PROD = 30030;
    long long n, L;
    vector<int> p;                        // p[0] = 1 (unused), p[1] = 2, ...: the primes up to max(sqrt(n), 13)
    vector<uint64_t> bits;                // bit v is set when v is prime
    vector<uint32_t> before;              // before[w] = number of primes below 64 * w
    vector<vector<int>> tab;              // tab[a][r] = phi(r, a) for 0 <= r <= PROD, a <= SA

    long long pi_small(long long v) const {  // pi(v) for 0 <= v <= L
        uint64_t mask = ((v & 63) == 63) ? ~0ULL : ((2ULL << (v & 63)) - 1);
        return before[v >> 6] + __builtin_popcountll(bits[v >> 6] & mask);
    }

    explicit MeisselLehmer(long long n_) : n(n_) {
        long long c = icbrt_ll(max(n, 1LL));
        L = max({n / (c + 1), c * c, isqrt_ll2(n), 16LL}) + 1;   // covers n / p_(a+1), p_a^2 and sqrt(n)
        // Segmented sieve of Eratosthenes to L, stored as a bitset with prefix counts per 64-bit word.
        long long r = isqrt_ll2(L);
        vector<char> small(r + 1, 1);
        vector<long long> base;
        for (long long i = 2; i <= r; ++i)
            if (small[i]) {
                base.push_back(i);
                for (long long j = i * i; j <= r; j += i) small[j] = 0;
            }
        size_t W = (size_t)(L >> 6) + 1;
        bits.assign(W, 0);
        const long long SEG = 1 << 18;
        vector<char> seg(SEG);
        for (long long lo = 0; lo <= L; lo += SEG) {
            long long hi = min(L, lo + SEG - 1);
            fill(seg.begin(), seg.end(), 1);
            for (long long q : base) {
                if (q * q > hi) break;
                for (long long j = max(q * q, (lo + q - 1) / q * q); j <= hi; j += q) seg[j - lo] = 0;
            }
            for (long long v = max(lo, 2LL); v <= hi; ++v)
                if (seg[v - lo]) bits[v >> 6] |= 1ULL << (v & 63);
        }
        before.assign(W, 0);
        for (size_t w = 1; w < W; ++w) before[w] = before[w - 1] + __builtin_popcountll(bits[w - 1]);
        p.push_back(1);                   // only the primes up to sqrt(n) are needed by index
        for (long long v = 2; v <= max(isqrt_ll2(n), 13LL); ++v)
            if (bits[v >> 6] >> (v & 63) & 1) p.push_back((int)v);
        // phi(r, a) for a <= SA by the recurrence itself, on 0..PROD.
        tab.assign(SA + 1, vector<int>(PROD + 1));
        for (int r = 0; r <= PROD; ++r) tab[0][r] = r;
        for (int a = 1; a <= SA; ++a)
            for (int r = 0; r <= PROD; ++r) tab[a][r] = tab[a - 1][r] - tab[a - 1][r / p[a]];
    }

    // phi(x, a) = #{1 <= m <= x : no prime factor of m is among p[1..a]}.
    long long phi(long long x, int a) const {
        if (x <= 0) return 0;
        if (a == 0) return x;
        if (a <= SA) return x / PROD * tab[a][PROD] + tab[a][x % PROD];  // phi(., a) is periodic mod PROD
        if ((long long)p[a] * p[a] >= x)                                 // no composite survives: 1 and primes in (p_a, x]
            return x < p[a] ? 1 : pi_small(x) - a + 1;
        if (x <= L && (long long)p[a] * p[a] * p[a] >= x) {              // survivors: 1, primes, p_i p_j with a < i <= j
            long long res = pi_small(x) - a + 1;
            int b = (int)pi_small(isqrt_ll2(x));
            for (int i = a + 1; i <= b; ++i) res += pi_small(x / p[i]) - (i - 1);
            return res;
        }
        return phi(x, a - 1) - phi(x / p[a], a - 1);                     // remove the multiples of p_a
    }

    long long count() const {
        if (n < 2) return 0;
        if (n <= L) return pi_small(n);
        int a = (int)pi_small(icbrt_ll(n));   // a = pi(n^(1/3))
        int b = (int)pi_small(isqrt_ll2(n));  // b = pi(n^(1/2))
        long long res = phi(n, a) + a - 1;
        for (int i = a + 1; i <= b; ++i)      // P2: products p_i * p_j <= n with a < i <= j
            res -= pi_small(n / p[i]) - (i - 1);
        return res;
    }
};
// ---- end of template ----

// The number of k in [0, x] with bit b set.
long long ones_upto(long long x, int b) {
    if (x < 0) return 0;
    long long period = 1LL << (b + 1), half = 1LL << b;
    return (x + 1) / period * half + max(0LL, (x + 1) % period - half);
}

// cnt[b] = #{ 1 <= x <= n : bit b of g(x) is 1 }.
vector<long long> bit_counts(long long n) {
    vector<long long> cnt(BITS, 0);
    if (n < 2) return cnt;  // only x = 1, g(1) = 0
    MeisselLehmer ml(n);
    long long pi_n = ml.count();
    int small = (int)ml.pi_small(isqrt_ll2(n));  // the primes p_1 .. p_small are <= sqrt(n)
    for (int k = 1; k <= small; ++k) {
        long long with_lpf_p = ml.phi(n / ml.p[k], k - 1);  // includes p_k itself (y = 1)
        for (int b = 0; b < BITS; ++b)
            if (k >> b & 1) cnt[b] += with_lpf_p;
    }
    for (int b = 0; b < BITS; ++b) cnt[b] += ones_upto(pi_n, b) - ones_upto(small, b);
    return cnt;
}

int main() {
    if (FILE* f = fopen("MATRIX.INP", "r")) {
        fclose(f);
        if (!freopen("MATRIX.INP", "r", stdin) || !freopen("MATRIX.OUT", "w", stdout)) return 0;
    }
    long long m, n;
    if (!(cin >> m >> n)) return 0;
    vector<long long> R = bit_counts(m), C = bit_counts(n);
    long long ans = (m % MOD) * (n % MOD) % MOD;  // the "+ 1" of every cell
    for (int b = 0; b < BITS; ++b) {
        long long r1 = R[b] % MOD, r0 = (m - R[b]) % MOD, c1 = C[b] % MOD, c0 = (n - C[b]) % MOD;
        long long pairs = (r1 * c0 + r0 * c1) % MOD;  // cells whose xor has bit b set
        ans = (ans + (1LL << b) % MOD * pairs) % MOD;
    }
    cout << ans << '\n';
    return 0;
}
