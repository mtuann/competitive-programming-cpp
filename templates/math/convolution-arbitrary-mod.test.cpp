// Stress test: convolution-arbitrary-mod.cpp against the schoolbook product in __int128, on random lengths and
// moduli below 2^31 (with all-(m-1) inputs, the largest coefficients), plus a long all-(m-1) product whose
// coefficients are known exactly ((m - 1)^2 = 1 mod m, so coefficient k is the number of terms mod m).
#define main template_demo_main
#include "convolution-arbitrary-mod.cpp"
#undef main

#include <cassert>
#include <random>

static vector<long long> brute(const vector<long long>& a, const vector<long long>& b, long long m) {
    vector<__int128> c(a.size() + b.size() - 1, 0);
    for (size_t i = 0; i < a.size(); ++i)
        for (size_t j = 0; j < b.size(); ++j) c[i + j] += (__int128)a[i] * b[j];
    vector<long long> r(c.size());
    for (size_t i = 0; i < c.size(); ++i) r[i] = (long long)(c[i] % m);
    return r;
}

int main() {
    mt19937_64 rng(31);
    // worked example of the page: (1 + 2x + 3x^2)(4 + 5x)
    assert(convolution_mod({1, 2, 3}, {4, 5}, 1000000007) == (vector<long long>{4, 13, 22, 15}));
    assert(convolution_mod({1000000006}, {1000000006}, 1000000007) == (vector<long long>{1}));
    assert(convolution_mod({0}, {0}, 1) == (vector<long long>{0}));
    // the single primes agree with plain NTT arithmetic
    assert(convolution_mod_p<P2>({1, 1}, {1, 1}) == (vector<int>{1, 2, 1}));
    // random small cases
    const long long fixed_m[] = {1, 2, 3, 998244353, 1000000007, 1000000009, 2147483647};
    for (int round = 0; round < 3000; ++round) {
        long long m = (round % 3 == 0) ? fixed_m[rng() % 7] : 1 + (long long)(rng() % 2147483647ULL);
        int n = 1 + (int)(rng() % 40), k = 1 + (int)(rng() % 40);
        vector<long long> a(n), b(k);
        bool extreme = round % 5 == 0;
        for (auto& x : a) x = extreme ? m - 1 : (long long)(rng() % m);
        for (auto& x : b) x = extreme ? m - 1 : (long long)(rng() % m);
        assert(convolution_mod(a, b, m) == brute(a, b, m));
    }
    // long product at the extreme: 2^19 entries each, all m - 1, m = 2^31 - 1 (true coefficients up to 2^19 (m-1)^2 ~ 2.4e24)
    {
        const long long m = 2147483647;
        const int L = 1 << 19;
        vector<long long> a(L, m - 1), b(L, m - 1);
        vector<long long> c = convolution_mod(a, b, m);
        assert((int)c.size() == 2 * L - 1);
        for (int k = 0; k < 2 * L - 1; ++k) {
            long long terms = min(k, 2 * L - 2 - k) + 1;
            assert(c[k] == terms % m);
        }
    }
    // long random product modulo 10^9 + 7, spot-checked coefficients
    {
        const long long m = 1000000007;
        int n = 1 << 17, k = (1 << 17) - 5;
        vector<long long> a(n), b(k);
        for (auto& x : a) x = (long long)(rng() % m);
        for (auto& x : b) x = (long long)(rng() % m);
        vector<long long> c = convolution_mod(a, b, m);
        for (int t = 0; t < 60; ++t) {
            int idx = (t < 3) ? (t == 0 ? 0 : t == 1 ? n + k - 2 : n - 1) : (int)(rng() % c.size());
            __int128 s = 0;
            for (int i = max(0, idx - k + 1); i <= min(idx, n - 1); ++i) s += (__int128)a[i] * b[idx - i];
            assert(c[idx] == (long long)(s % m));
        }
    }
    cout << "convolution-arbitrary-mod: ok\n";
    return 0;
}
