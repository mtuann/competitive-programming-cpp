// Stress test: LinearSieve (lp, primes, mu, phi) against trial-division factorization for every n <= 20000,
// the identities sum_{d | n} mu(d) = [n = 1] and sum_{d | n} phi(d) = n, count_coprime_pairs and
// pairs_with_gcd_exactly against O(n^2) gcd counting on random arrays (small and wide values, duplicates, 1s).
#define main template_demo_main
#include "mobius-linear-sieve.cpp"
#undef main

#include <cassert>
#include <numeric>
#include <random>

static mt19937_64 rng(2417);

int main() {
    assert(count_coprime_pairs({2, 3, 4, 6, 9, 12}) == 4);
    assert(count_coprime_pairs({5, 4, 20, 1, 16, 17, 5, 15}) == 19);
    assert(count_coprime_pairs({1}) == 0);
    assert(count_coprime_pairs({1, 1}) == 1);

    const int N = 20000;
    LinearSieve s(N);
    vector<int> musum(N + 1, 0), physum(N + 1, 0);
    for (int n = 1; n <= N; ++n) {
        int x = n, k = 0, ph = n, smallest = 0;
        bool square = false;
        for (int p = 2; 1LL * p * p <= x; ++p) {
            if (x % p) continue;
            if (!smallest) smallest = p;
            int e = 0;
            while (x % p == 0) x /= p, ++e;
            ++k;
            square |= e >= 2;
            ph = ph / p * (p - 1);
        }
        if (x > 1) {
            if (!smallest) smallest = x;
            ++k;
            ph = ph / x * (x - 1);
        }
        int mu = square ? 0 : (k % 2 ? -1 : 1);
        assert(s.mu[n] == mu && s.phi[n] == ph);
        if (n > 1) assert(s.lp[n] == smallest);
        for (int m = n; m <= N; m += n) musum[m] += s.mu[n], physum[m] += s.phi[n];
    }
    for (int n = 1; n <= N; ++n) assert(musum[n] == (n == 1) && physum[n] == n);
    assert((int)s.primes.size() == 2262);  // pi(20000)

    for (int it = 0; it < 400; ++it) {
        int n = 1 + rng() % 60;
        int lim = it % 3 == 0 ? 12 : (it % 3 == 1 ? 200 : 1000000);
        vector<int> a(n);
        for (int& x : a) x = 1 + rng() % lim;
        if (it % 5 == 0) a[0] = 1;
        long long brute = 0;
        int max_v = *max_element(a.begin(), a.end());
        vector<long long> exact(max_v + 1, 0);
        for (int i = 0; i < n; ++i)
            for (int j = i + 1; j < n; ++j) {
                int g = std::gcd(a[i], a[j]);
                brute += g == 1;
                ++exact[g];
            }
        assert(count_coprime_pairs(a) == brute);
        assert(pairs_with_gcd_exactly(a) == exact);
    }
    // 1e5 ones: C(1e5, 2) needs 64 bits
    assert(count_coprime_pairs(vector<int>(100000, 1)) == 4999950000LL);
    return 0;
}
