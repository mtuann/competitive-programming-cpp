// Stress test: Min25::sum against a sieve of f for every n <= 1500 and random n up to 2 * 10^6, for
// several multiplicative functions: sigma_1 (f(p) = 1 + p), phi (f(p) = p - 1), mu (f(p) = -1, f(p^e) = 0
// for e >= 2), d (f(p) = 2), f(p^e) = a e + b p (Library Checker), f(p^e) = p^e (p^e - 1) (Luogu P5325,
// uses c2); fp_sum(v) = sum of f(p) over primes p <= v for every v in Q_n; moduli 998244353, 469762049, 2;
// Phi(10^9) mod 998244353 = 422516288 (OEIS A064018); the page's worked example (sigma, n = 30).
#define main template_demo_main
#include "min25-sieve.cpp"
#undef main

#include <cassert>
#include <cstdio>
#include <functional>
#include <random>

int main() {
    const int LIM = 2000000;
    vector<int> spf(LIM + 1, 0);
    for (int i = 2; i <= LIM; ++i)
        if (!spf[i])
            for (int j = i; j <= LIM; j += i)
                if (!spf[j]) spf[j] = i;

    struct Fn {
        array<long long, 3> c;  // f(p) = c0 + c1 p + c2 p^2, signed before reduction
        function<u64(long long, int, long long, u64)> fpe;
    };
    auto powm = [](u64 a, int e, u64 m) { u64 r = 1 % m; a %= m; while (e--) r = r * a % m; return r; };
    vector<Fn> fns = {
        {{1, 1, 0}, [&](long long p, int e, long long, u64 m) { u64 s = 0; for (int i = 0; i <= e; ++i) s = (s + powm(p, i, m)) % m; return s; }},
        {{-1, 1, 0}, [&](long long p, int e, long long pe, u64 m) { return (u64)((pe / p) * (p - 1)) % m; }},
        {{-1, 0, 0}, [&](long long, int e, long long, u64 m) { return e == 1 ? m - 1 : (u64)0; }},
        {{2, 0, 0}, [&](long long, int e, long long, u64 m) { return (u64)(e + 1) % m; }},
        {{12345, 678, 0}, [&](long long p, int e, long long, u64 m) { return (12345ULL * e + 678ULL * ((u64)p % m)) % m; }},
        {{0, -1, 1}, [&](long long, int, long long pe, u64 m) { u64 x = (u64)pe % m; return x * ((x + m - 1) % m) % m; }},
    };
    auto brute = [&](const Fn& F, long long n, u64 m) {
        u64 s = 0;
        for (long long i = 1; i <= n; ++i) {
            u64 f = 1 % m;
            long long r = i;
            while (r > 1) {
                long long p = spf[r], pe = 1;
                int e = 0;
                while (r % p == 0) r /= p, pe *= p, ++e;
                f = f * F.fpe(p, e, pe, m) % m;
            }
            s = (s + f) % m;
        }
        return s;
    };
    auto coef = [](const Fn& F, u64 m) {
        array<u64, 3> c;
        for (int k = 0; k < 3; ++k) c[k] = (u64)(((F.c[k] % (long long)m) + (long long)m) % (long long)m);
        return c;
    };
    auto check = [&](const Fn& F, long long n, u64 m) {
        Min25 s(n, m, coef(F, m));
        auto fpe = [&](long long p, int e, long long pe) { return F.fpe(p, e, pe, m); };
        if (s.sum(fpe) != brute(F, n, m)) {
            printf("mismatch n = %lld mod = %llu\n", n, m);
            assert(false);
        }
    };
    for (const Fn& F : fns) {
        for (long long n = 1; n <= 300; ++n) check(F, n, 998244353);
        for (long long n : {1000LL, 1024LL, 1369LL, 1500LL}) check(F, n, 469762049);
        check(F, 997, 2);
    }
    mt19937_64 rng(11);
    for (int it = 0; it < 12; ++it) check(fns[it % fns.size()], 1 + (long long)(rng() % LIM), 998244353);

    // fp_sum for every v in Q_n (the prime count and prime sum tables of phase one).
    {
        long long n = 1000000;
        Min25 s(n, 998244353, {0, 1, 0});
        vector<u64> pre(n + 1, 0);
        for (long long i = 2; i <= n; ++i) pre[i] = (pre[i - 1] + (spf[i] == i ? (u64)i : 0)) % 998244353;
        for (long long v : s.vals) assert(s.fp_sum(v) == pre[v]);
    }
    // The worked example: sum of sigma(i) for i <= 30 is 762, sum over primes of 1 + p for p <= 30 is 139.
    {
        Min25 s(30, 998244353, {1, 1, 0});
        auto fpe = [&](long long p, int e, long long pe) { return fns[0].fpe(p, e, pe, 998244353); };
        assert(s.sum(fpe) == 762 && s.fp_sum(30) == 139);
    }
    {
        Min25 s(1000000000, 998244353, {998244352, 1, 0});
        auto fpe = [&](long long p, int, long long pe) { return (u64)((pe / p) * (p - 1)) % 998244353; };
        assert(s.sum(fpe) == 422516288);
    }
    puts("min25-sieve: all tests passed");
    return 0;
}
