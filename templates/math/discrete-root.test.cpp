// Stress test: kth_root against brute force for every prime p < 300, every k in [0, 2p] plus a few huge k,
// and every y in [0, p) (existence must match, a returned x must satisfy x^k = y); primitive_root against
// the definition for p < 3000; log_in_subgroup against brute force; random k-th powers for big primes
// (998244353, 10^9 + 7, 10^9 + 9, a safe prime, 2^40-range primes), where y * (non-k-th power) must
// give -1 exactly when the criterion y^((p-1)/d) = 1 fails.
#define main template_demo_main
#include "discrete-root.cpp"
#undef main

#include <cassert>
#include <cstdio>
#include <random>

static bool small_prime(ll n) {
    if (n < 2) return false;
    for (ll d = 2; d * d <= n; ++d)
        if (n % d == 0) return false;
    return true;
}

int main() {
    assert(kth_root(8, 3, 13) == 5 && kth_root(10, 0, 11) == -1 && kth_root(1, 0, 11) != -1);

    for (ll p = 2; p < 3000; ++p) {
        if (!small_prime(p)) continue;
        ll g = primitive_root(p);
        ll smallest = 1;  // the smallest primitive root by brute force: order exactly p - 1
        for (;; ++smallest) {
            ll ord = 1, v = smallest % p;
            while (v != 1) v = mul_mod(v, smallest, p), ++ord;
            if (ord == p - 1) break;
        }
        assert(g == smallest);
    }

    for (ll p = 2; p < 300; ++p) {
        if (!small_prime(p)) continue;
        std::vector<ll> ks;
        for (ll k = 0; k <= 2 * p; ++k) ks.push_back(k);
        for (ll k : {1000000000LL, 999999999LL, 735134400LL, 998244352LL}) ks.push_back(k);
        for (ll k : ks) {
            std::vector<char> hit(p, 0);
            for (ll x = 0; x < p; ++x) hit[pow_mod(x, k, p)] = 1;  // pow_mod(0, 0) = 1: 0^0 = 1
            for (ll y = 0; y < p; ++y) {
                ll x = kth_root(y, k, p);
                if (!hit[y]) {
                    assert(x == -1);
                } else {
                    assert(0 <= x && x < p && pow_mod(x, k, p) == y);
                }
            }
        }
        // log_in_subgroup: h = g^d has order m = (p - 1) / d; every y = h^u is found with h^u' = y.
        ll g = primitive_root(p);
        for (ll d = 1; d < p; ++d) {
            if ((p - 1) % d != 0) continue;
            ll m = (p - 1) / d, h = pow_mod(g, d, p);
            for (ll u = 0; u < m; ++u) assert(log_in_subgroup(h, pow_mod(h, u, p), m, p) == u);
            if (m < p - 1) assert(log_in_subgroup(h, g, m, p) == -1);  // g is not in the subgroup
        }
    }

    std::mt19937_64 gen(7);
    for (ll p : {998244353LL, 1000000007LL, 1000000009LL, 999999937LL, 2000000579LL /* (p-1)/2 prime */,
                 1099511627791LL, 469762049LL}) {
        for (int it = 0; it < 300; ++it) {
            ll x = 1 + (ll)(gen() % (unsigned long long)(p - 1));
            ll k = (ll)(gen() % 1000000001ULL);
            if (it % 3 == 0) k = (ll)(gen() % 64) + 2;
            if (it % 3 == 1) k = (p - 1) / ((ll)(gen() % 6) + 2) * ((ll)(gen() % 3) + 1);
            ll y = pow_mod(x, k, p);
            ll r = kth_root(y, k, p);
            assert(r >= 0 && pow_mod(r, k, p) == y);
            ll y2 = mul_mod(y, (ll)(gen() % (unsigned long long)(p - 1)) + 1, p);
            ll d = std::gcd(k, p - 1);
            bool exists = k == 0 ? y2 == 1 : pow_mod(y2, (p - 1) / d, p) == 1;
            ll r2 = kth_root(y2, k, p);
            assert(exists ? r2 >= 0 && pow_mod(r2, k, p) == y2 : r2 == -1);
        }
    }
    puts("discrete-root: all tests passed");
    return 0;
}
