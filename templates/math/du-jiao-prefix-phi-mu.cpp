// Template: Du Jiao sieve (Du's sieve): prefix sums of phi and mu, and of any f with an easy Dirichlet partner
// Signal: one huge n (up to about 1e10-1e11) and the answer is sum_{i<=n} phi(i), sum_{i<=n} mu(i), or the
//         prefix sum of an f with f * g = h where the prefix sums of g and h take O(1) (phi * 1 = id, mu * 1 = e).
// Assumes: arithmetic tables indexed by the value itself: S(x) = f(1) + ... + f(x), S(0) = 0. A query x of
//          DuSieve::get must lie in Q_n = { floor(n / i) : 1 <= i <= n } (n itself always does); g(1) = 1.
//          All sums are taken modulo `mod` with 2 <= mod <= 2^62 (products in unsigned __int128); a mod larger
//          than every true value gives the exact value (sum_mu does that and centers the result).
// Exposes: sieve_limit(n), struct SmallSieve (linear sieve of phi, mu up to K), struct DuSieve<G, H>
//          (get(x) = S(x) mod `mod` for x in Q_n), sum_phi(n, mod), sum_mu(n) (exact, signed).
// Complexity: O(n^(2/3)) time with the sieve limit K = n^(2/3) (O(n^(3/4)) with no sieve); memory O(K) for the
//             sieve plus O(n / K) memoized states: about 60 MB at n = 1e10. Measured 0.09 s for sum_phi(1e10).
// Main trap: forgetting the d = 1 term is the unknown (the sum starts at d = 2), using the block length
//            r - l + 1 where g is not 1 (the coefficient is G(r) - G(l - 1)), keying the memo by x instead of
//            n / x in an array of size x, or n * (n + 1) / 2 in 64 bits (overflows for n above 4.29e9).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/min25-du-jiao/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/min25-du-jiao/sumoftotientfunction/

#include <cassert>
#include <cmath>
#include <iostream>
#include <utility>
#include <vector>

using namespace std;
using u64 = unsigned long long;
using u128 = unsigned __int128;

// K = n^(2/3) (at least 1, at most n): the values up to K come from the linear sieve.
long long sieve_limit(long long n) {
    long long c = (long long)cbrt((double)n);
    while ((c + 1) * (c + 1) * (c + 1) <= n) ++c;
    return max(1LL, min(n, c * c));
}

// Linear sieve: phi[x], mu[x] for 1 <= x <= K, indexed by the value itself.
struct SmallSieve {
    vector<int> phi;
    vector<signed char> mu;
    explicit SmallSieve(int K) : phi(K + 1, 0), mu(K + 1, 0) {
        vector<int> primes;
        vector<bool> composite(K + 1, false);
        if (K >= 1) phi[1] = mu[1] = 1;
        for (int i = 2; i <= K; ++i) {
            if (!composite[i]) primes.push_back(i), phi[i] = i - 1, mu[i] = -1;
            for (int p : primes) {
                if ((long long)i * p > K) break;
                composite[i * p] = true;
                if (i % p == 0) {
                    phi[i * p] = phi[i] * p;
                    mu[i * p] = 0;
                    break;
                }
                phi[i * p] = phi[i] * (p - 1);
                mu[i * p] = -mu[i];
            }
        }
    }
};

// S(x) = f(1) + ... + f(x) for x in Q_n, from f * g = h with g(1) = 1:
//   S(x) = H(x) - sum_{d=2..x} g(d) * S(floor(x / d)),   grouped over blocks of equal floor(x / d).
// small[x] = S(x) mod `mod` for x <= K; G(x), H(x) = prefix sums of g and h, already reduced mod `mod`.
template <class PrefG, class PrefH>
struct DuSieve {
    long long n, K;
    u64 mod;
    vector<u64> small;   // S(x) for 0 <= x <= K
    vector<u64> big;     // big[n / x] = S(x) for x > K (n / x < n / K, one slot per x)
    vector<char> known;
    PrefG G;
    PrefH H;

    DuSieve(long long n, long long K, u64 mod, vector<u64> small, PrefG G, PrefH H)
        : n(n), K(K), mod(mod), small(std::move(small)), big(n / K + 1), known(n / K + 1, 0), G(G), H(H) {}

    u64 get(long long x) {
        if (x <= K) return small[x];
        long long id = n / x;
        assert(n / id == x);  // x must be in Q_n
        if (known[id]) return big[id];
        u64 res = H(x);
        for (long long l = 2, r; l <= x; l = r + 1) {
            long long q = x / l;
            r = x / q;  // floor(x / d) = q exactly for d in [l, r]
            u64 coef = (G(r) + mod - G(l - 1)) % mod;
            res = (res + mod - (u64)((u128)coef * get(q) % mod)) % mod;
        }
        known[id] = 1;
        return big[id] = res;
    }
};

// sum_{i<=n} phi(i) mod `mod`, from phi * 1 = id: G(x) = x, H(x) = x (x + 1) / 2.
u64 sum_phi(long long n, u64 mod) {
    if (n <= 0) return 0;
    long long K = sieve_limit(n);
    SmallSieve sv((int)K);
    vector<u64> small(K + 1, 0);
    for (long long x = 1; x <= K; ++x) small[x] = (small[x - 1] + (u64)sv.phi[x]) % mod;
    auto G = [mod](long long x) { return (u64)x % mod; };
    auto H = [mod](long long x) { return (u64)((u128)x * (u128)(x + 1) / 2 % mod); };
    DuSieve du(n, K, mod, std::move(small), G, H);
    return du.get(n);
}

// sum_{i<=n} mu(i) exactly (the Mertens function), from mu * 1 = e: G(x) = x, H(x) = 1.
// Computed modulo 2^62 and centered: |M(n)| is far below 2^61.
long long sum_mu(long long n) {
    if (n <= 0) return 0;
    const u64 mod = 1ULL << 62;
    long long K = sieve_limit(n);
    SmallSieve sv((int)K);
    vector<u64> small(K + 1, 0);
    for (long long x = 1; x <= K; ++x) small[x] = (small[x - 1] + mod + (u64)(long long)sv.mu[x]) % mod;
    auto G = [](long long x) { return (u64)x % (1ULL << 62); };
    auto H = [](long long) { return (u64)1; };
    DuSieve du(n, K, mod, std::move(small), G, H);
    u64 v = du.get(n);
    return v >= mod / 2 ? (long long)v - (long long)mod : (long long)v;
}

int main() {
    cout << sum_phi(10, 998244353) << '\n';     // 32
    cout << sum_mu(10) << '\n';                  // -1
    cout << sum_phi(1000000000, 1ULL << 62) << '\n';  // 303963551173008414 (exact)
    return 0;
}
