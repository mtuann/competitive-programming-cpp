// Problem: VOI 2022 Bài 6 - Xây dựng ma trận (Building a Matrix)
// Judge: VNOJ (voi22_matrix)
// Source URL: https://oj.vnoi.info/problem/voi22_matrix
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/min25-du-jiao/voi22matrix/
// Approach: the lexicographically smallest matrix is A[i][j] = (g(i) xor g(j)) + 1, where g(1) = 0 and
//           g(x) = k when the smallest prime factor of x is the k-th prime. So
//           S = m n + sum over bits b of 2^b (R1_b C0_b + R0_b C1_b), where R1_b counts the i <= m with bit b of
//           g(i) set (C for the columns). The counts come from one Lucy_Hedgehog run per dimension
//           (templates/math/lucy-prime-count.cpp): round p removes exactly the composites whose smallest prime
//           factor is p, and the primes above sqrt(n) are indices pi(sqrt n) + 1 .. pi(n), one number each.
//           O(n^(3/4) / log n) per dimension: 0.04 s at m = n = 1e9.
// I/O: the statement names MATRIX.INP / MATRIX.OUT; this reads them when MATRIX.INP exists, else stdin/stdout.

#include <algorithm>
#include <cmath>
#include <cstdio>
#include <iostream>
#include <vector>

using namespace std;

const long long MOD = 1000000007LL;
const int BITS = 27;  // g(x) <= pi(1e9) = 50847534 < 2^26: 26 bits suffice, 27 keeps a margin

long long isqrt_ll(long long n) {
    long long r = (long long)sqrtl((long double)n);
    while (r * r > n) --r;
    while ((r + 1) * (r + 1) <= n) ++r;
    return r;
}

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
    long long sq = isqrt_ll(n);
    vector<long long> vals, g;  // Q_n in descending order (vals[0] = n); g[i] = Lucy's count at vals[i]
    vector<int> small_id(sq + 2), large_id(sq + 2);
    for (long long l = 1; l <= n; l = n / (n / l) + 1) {
        long long v = n / l;
        if (v <= sq) small_id[v] = (int)vals.size();
        else large_id[n / v] = (int)vals.size();
        vals.push_back(v);
        g.push_back(v - 1);
    }
    auto idx = [&](long long v) { return v <= sq ? small_id[v] : large_id[n / v]; };
    long long k = 0;  // the number of primes seen so far
    for (long long p = 2; p <= sq; ++p) {
        if (g[idx(p)] == g[idx(p - 1)]) continue;  // p is not prime
        long long below = g[idx(p - 1)];            // pi(p - 1)
        ++k;                                        // p = p_k
        // Lucy's round p lowers g(n) by the composites <= n with smallest prime factor p; add p itself.
        long long with_lpf_p = g[idx(n / p)] - below + 1;
        for (int b = 0; b < BITS; ++b)
            if (k >> b & 1) cnt[b] += with_lpf_p;
        long long p2 = p * p;
        for (size_t i = 0; i < vals.size() && vals[i] >= p2; ++i) g[i] -= g[idx(vals[i] / p)] - below;
    }
    long long pi_n = g[0];
    // A prime p > sqrt(n) is the only x <= n with smallest prime factor p: indices k + 1 .. pi(n), once each.
    for (int b = 0; b < BITS; ++b) cnt[b] += ones_upto(pi_n, b) - ones_upto(k, b);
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
