// Problem: Counting Primes
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/counting_primes
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/min25-du-jiao/countingprimes-meissel/
// Approach: Meissel-Lehmer (templates/math/meissel-lehmer.cpp): pi(N) = phi(N, a) + a - 1 - P2(N, a) with
//           a = pi(cbrt N), a segmented sieve to about N^(2/3) and the phi recursion with three cut-offs.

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
    long long n;
    if (!(cin >> n)) return 0;
    cout << meissel_lehmer(n) << '\n';
    return 0;
}
