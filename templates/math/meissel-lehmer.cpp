// Template: Meissel-Lehmer prime counting: pi(n) = phi(n, a) + a - 1 - P2(n, a) with a = pi(cbrt(n))
// Signal: "count the primes up to n" with n from about 1e11 up to 1e13, where Lucy_Hedgehog's O(n^(3/4))
//         becomes slow; or pi(n) for one n with little memory per query.
// Assumes: 0 <= n <= 1e13 (the sieve to n^(2/3) needs about 0.19 bytes per number: 87 MB at n = 1e13).
//          Primes are 1-based: p[1] = 2, p[2] = 3, ...; phi(x, a) counts the integers 1..x with no prime
//          factor among p[1..a] (1 is counted). Counts are exact (long long).
// Exposes: struct MeisselLehmer (MeisselLehmer(n): sieve for this n; pi_small(v) for v <= L; phi(x, a);
//          count()), icbrt_ll(n), isqrt_ll2(n), meissel_lehmer(n).
// Complexity: segmented sieve O(L log log L) with L about n^(2/3), O(L) bits of memory; the phi recursion with
//             the three cut-offs below is the smaller part in practice (no proven bound is claimed for it here;
//             the Lagarias-Miller-Odlyzko variant is O(n^(2/3) / log n)).
//             Measured (Apple M4, clang -O2): 1e11 in 0.04 s, 1e12 in 0.21 s, 1e13 in 1.05 s and 91 MB
//             (Lucy_Hedgehog: 0.07 s, 0.37 s, 1.96 s).
// Main trap: P2 must use pi(n / p_i) - (i - 1), not pi(n / p_i) - i; the leaf "p_a^2 >= x" counts 1 and the
//            primes in (p_a, x], which is 1 (not pi(x) - a + 1) when x < p_a; the sieve must reach
//            n / p_(a+1), the largest argument of pi in P2.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/min25-du-jiao/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/min25-du-jiao/countingprimes-meissel/

#include <algorithm>
#include <cmath>
#include <cstdint>
#include <iostream>
#include <vector>

using namespace std;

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

long long meissel_lehmer(long long n) { return MeisselLehmer(n).count(); }

int main() {
    MeisselLehmer ml(100);
    cout << ml.phi(100, 2) << '\n';               // 33: 1..100 without the factors 2 and 3
    cout << ml.count() << '\n';                   // 25 = 33 + 2 - 1 - 9
    cout << meissel_lehmer(100000000000LL) << '\n';  // 4118054813
    return 0;
}
