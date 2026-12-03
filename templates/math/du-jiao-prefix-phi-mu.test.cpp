// Stress test: sum_phi and sum_mu against a sieve for every n <= 3000 and random n up to 10^6 (moduli
// 998244353, 2^62 = exact, 2 and 7); DuSieve::get for every x in Q_n; the generic DuSieve with g = id on
// f(i) = i phi(i) ((id phi) * id = id^2); known values: Phi(10^9) = 303963551173008414,
// Phi(10^10) mod 998244353 = 866849765 (OEIS A064018), M(10^9) = -222, M(10^10) = -33722 (OEIS A084237);
// the page's worked example (n = 30: Q_30 and the values Phi(x)).
#define main template_demo_main
#include "du-jiao-prefix-phi-mu.cpp"
#undef main

#include <cstdio>
#include <random>

int main() {
    const int LIM = 1000000;
    vector<long long> phi(LIM + 1), mu(LIM + 1, 1);
    for (int i = 0; i <= LIM; ++i) phi[i] = i;
    vector<bool> comp(LIM + 1, false);
    for (int p = 2; p <= LIM; ++p) {
        if (comp[p]) continue;
        for (int j = p; j <= LIM; j += p) {
            if (j > p) comp[j] = true;
            phi[j] -= phi[j] / p;
            mu[j] = -mu[j];
        }
        for (long long j = (long long)p * p; j <= LIM; j += (long long)p * p) mu[j] = 0;
    }
    vector<long long> P(LIM + 1, 0), M(LIM + 1, 0), Q(LIM + 1, 0);  // Q = sum i phi(i) mod 998244353
    const u64 MOD = 998244353;
    for (int i = 1; i <= LIM; ++i) {
        P[i] = P[i - 1] + phi[i];
        M[i] = M[i - 1] + mu[i];
        Q[i] = (Q[i - 1] + (long long)i * phi[i]) % (long long)MOD;
    }
    // The linear sieve itself.
    SmallSieve sv(LIM);
    for (int i = 1; i <= LIM; ++i) assert(sv.phi[i] == phi[i] && sv.mu[i] == mu[i]);

    auto check = [&](long long n) {
        for (u64 mod : {MOD, 1ULL << 62, 2ULL, 7ULL}) assert(sum_phi(n, mod) == (u64)(P[n] % (long long)mod));
        assert(sum_mu(n) == M[n]);
    };
    for (long long n = 0; n <= 3000; ++n) check(n);
    mt19937_64 rng(2026);
    for (int it = 0; it < 150; ++it) check(1 + (long long)(rng() % LIM));

    // Every state of one run, not only the answer: get(x) for all x in Q_n, phi and id * phi.
    for (long long n : {30LL, 1000LL, 999999LL, 1000000LL}) {
        long long K = sieve_limit(n);
        SmallSieve s((int)K);
        vector<u64> a(K + 1, 0), b(K + 1, 0);
        for (long long x = 1; x <= K; ++x) {
            a[x] = (a[x - 1] + s.phi[x]) % MOD;
            b[x] = (b[x - 1] + (u64)x * s.phi[x]) % MOD;
        }
        auto G1 = [&](long long x) { return (u64)x % MOD; };
        auto H1 = [&](long long x) { return (u64)((u128)x * (x + 1) / 2 % MOD); };
        auto H2 = [&](long long x) { return (u64)((u128)x * (x + 1) * (2 * x + 1) / 6 % MOD); };
        DuSieve d1(n, K, MOD, a, G1, H1);
        DuSieve d2(n, K, MOD, b, H1, H2);  // g = id: G = sum of i; h = id^2: H = sum of i^2
        for (long long l = 1; l <= n; l = n / (n / l) + 1) {
            long long x = n / l;
            assert(d1.get(x) == (u64)(P[x] % (long long)MOD));
            assert(d2.get(x) == (u64)Q[x]);
        }
    }

    // The worked example: Q_30 and Phi on it.
    {
        vector<long long> q;
        for (long long l = 1; l <= 30; l = 30 / (30 / l) + 1) q.push_back(30 / l);
        assert((q == vector<long long>{30, 15, 10, 7, 6, 5, 4, 3, 2, 1}));
        assert(sieve_limit(30) == 9 && P[30] == 278 && P[15] == 72 && P[10] == 32);
    }

    // Known large values.
    assert(sum_phi(1000000000, 1ULL << 62) == 303963551173008414ULL);
    assert(sum_phi(10000000000LL, MOD) == 866849765ULL);
    assert(sum_mu(1000000000) == -222);
    assert(sum_mu(10000000000LL) == -33722);
    assert(sum_phi(2147483647, 1ULL << 62) == 1401784457568941916ULL);  // the largest Luogu P4213 input
    assert(sum_mu(2147483647) == 9569);
    puts("du-jiao-prefix-phi-mu: all tests passed");
    return 0;
}
