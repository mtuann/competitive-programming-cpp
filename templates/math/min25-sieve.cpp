// Template: Min_25 sieve: sum_{i<=n} f(i) mod `mod` for a multiplicative f whose value on primes is a
//           polynomial f(p) = c0 + c1 p + c2 p^2 and whose value on prime powers is cheap to compute
// Signal: one huge n (up to about 1e11) and sum f(i) for a multiplicative f given on prime powers
//         (sigma, phi, mu, d, f(p^e) = a e + b p, ...), with no easy Dirichlet partner for Du's sieve.
// Assumes: 1 <= n <= 1e11 (p^2 sums in unsigned __int128); 2 <= mod < 2^32 (products of two residues fit in
//          64 bits); values indexed by the value itself. vals = Q_n in DESCENDING order, idx(v) as in
//          lucy-prime-count.cpp. fpe(p, e, pe) returns f(p^e) mod `mod` for a prime p, e >= 1, pe = p^e;
//          it must agree with the polynomial at e = 1.
// Exposes: struct Min25 (Min25(n, mod, {c0, c1, c2}), fp_sum(v) = sum of f(p) over primes p <= v for v in
//          Q_n, sum(fpe) = f(1) + ... + f(n) mod `mod`), isqrt_ll(n).
// Complexity: phase one (Lucy, one table per power) O(n^(3/4) / log n); phase two (the recursion over the
//             smallest prime factor) O(n^(1 - eps)) in theory, about n^(3/4) / log n in practice; O(sqrt(n))
//             memory. Measured 0.8 s for n = 1e11 with f(p^e) = a e + b p (Apple M4, clang -O2; 0.5 s of it phase one).
// Main trap: forgetting the term f(p^(e+1)) (numbers that are a pure prime power), starting the recursion
//            at the wrong prime (the primes below p_j must not be counted again), f(1) = 1 not added at the
//            end, or the primes list ending at sqrt(n) (the recursion needs one prime above sqrt(n)).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/min25-du-jiao/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/min25-du-jiao/sumofmultiplicativefunction/

#include <array>
#include <cmath>
#include <iostream>
#include <vector>

using namespace std;
using u64 = unsigned long long;
using u128 = unsigned __int128;

long long isqrt_ll(long long n) {
    long long r = (long long)sqrtl((long double)n);
    while (r * r > n) --r;
    while ((r + 1) * (r + 1) <= n) ++r;
    return r;
}

struct Min25 {
    long long n, sq;
    u64 mod;
    array<u64, 3> c;              // f(p) = c[0] + c[1] p + c[2] p^2
    vector<long long> vals;       // Q_n, descending
    vector<int> small_id, large_id;
    array<vector<u64>, 3> g;      // g[k][i] = sum of p^k over primes p <= vals[i]  (mod `mod`)
    vector<long long> primes;     // all primes up to sq, then one more
    vector<u64> fp_prefix;        // fp_prefix[j] = f(primes[0]) + ... + f(primes[j - 1])
    vector<u64> fsum;             // fsum[i] = sum of f(p) over primes p <= vals[i]

    int idx(long long v) const { return v <= sq ? small_id[v] : large_id[n / v]; }
    u64 fp(long long p) const {
        u64 pm = (u64)p % mod;
        return (c[0] + c[1] * pm % mod + c[2] * (pm * pm % mod) % mod) % mod;
    }
    u64 fp_sum(long long v) const { return fsum[idx(v)]; }  // v in Q_n

    Min25(long long n, u64 mod, array<u64, 3> coef) : n(n), sq(isqrt_ll(n)), mod(mod), small_id(sq + 2), large_id(sq + 2) {
        for (auto& x : coef) x %= mod;
        c = coef;
        // Primes up to 2 sq + 2: by Bertrand's postulate this contains a prime above sq.
        long long lim = 2 * sq + 2;
        vector<bool> comp(lim + 1, false);
        for (long long i = 2; i <= lim; ++i) {
            if (comp[i]) continue;
            if (primes.empty() || primes.back() <= sq) primes.push_back(i);
            for (long long j = i * i; j <= lim; j += i) comp[j] = true;
        }
        fp_prefix.assign(primes.size() + 1, 0);
        for (size_t j = 0; j < primes.size(); ++j) fp_prefix[j + 1] = (fp_prefix[j] + fp(primes[j])) % mod;

        // Phase one (Lucy): g_k(v) starts as sum_{i=2..v} i^k, then loses every composite.
        for (long long l = 1; l <= n; l = n / (n / l) + 1) {
            long long v = n / l;
            if (v <= sq) small_id[v] = (int)vals.size();
            else large_id[n / v] = (int)vals.size();
            vals.push_back(v);
            u128 V = (u128)v;
            g[0].push_back((u64)((V - 1) % mod));
            g[1].push_back((u64)((V * (V + 1) / 2 - 1) % mod));
            g[2].push_back((u64)((V * (V + 1) * (2 * V + 1) / 6 - 1) % mod));
        }
        // A power whose coefficient is 0 never reaches the answer: its table is left unsieved.
        for (long long p : primes) {
            if (p > sq) break;
            int below = idx(p - 1);
            u64 pk[3] = {1, (u64)p % mod, (u64)p % mod * ((u64)p % mod) % mod};
            for (size_t i = 0; i < vals.size() && vals[i] >= p * p; ++i) {
                int j = idx(vals[i] / p);
                for (int k = 0; k < 3; ++k)
                    if (c[k] != 0) g[k][i] = (g[k][i] + mod - pk[k] * ((g[k][j] + mod - g[k][below]) % mod) % mod) % mod;
            }
        }
        fsum.resize(vals.size());
        for (size_t i = 0; i < vals.size(); ++i)
            fsum[i] = (c[0] * g[0][i] % mod + c[1] * g[1][i] % mod + c[2] * g[2][i] % mod) % mod;
    }

    // S(x, j): sum of f(i) over 2 <= i <= x whose smallest prime factor is at least primes[j].
    template <class FPE>
    u64 S(long long x, size_t j, const FPE& fpe) const {
        if (primes[j] > x) return 0;
        u64 res = (fp_sum(x) + mod - fp_prefix[j]) % mod;  // the primes p in [primes[j], x]
        for (size_t k = j; k < primes.size() && primes[k] * primes[k] <= x; ++k) {
            long long p = primes[k];
            long long pe = p;
            for (int e = 1; pe * p <= x; ++e, pe *= p) {
                // i = p^e * m with lpf(m) > p (m >= 2), and i = p^(e+1) itself
                long long rest = x / pe;
                u64 inner = rest >= primes[k + 1] ? S(rest, k + 1, fpe) : 0;  // skip calls that return 0
                res = (res + fpe(p, e, pe) * inner % mod + fpe(p, e + 1, pe * p)) % mod;
            }
        }
        return res;
    }

    template <class FPE>
    u64 sum(const FPE& fpe) const { return (S(n, 0, fpe) + 1) % mod; }  // + f(1) = 1
};

int main() {
    const u64 MOD = 998244353;
    // sigma_1: f(p) = 1 + p, f(p^e) = 1 + p + ... + p^e. sum_{i<=10} sigma(i) = 87.
    Min25 m(10, MOD, {1, 1, 0});
    auto sigma = [&](long long p, int e, long long) {
        u64 s = 1, t = 1;
        for (int i = 0; i < e; ++i) t = t * ((u64)p % MOD) % MOD, s = (s + t) % MOD;
        return s;
    };
    cout << m.sum(sigma) << '\n';  // 87
    return 0;
}
