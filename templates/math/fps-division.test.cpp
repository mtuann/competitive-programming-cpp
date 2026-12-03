// Stress test: poly_divmod against schoolbook long division modulo the prime on random polynomials
// (sizes 1..60 with deg f < deg g, deg f = deg g, g constant, trailing zeros in f, f = 0, values small or
// anywhere below MOD), the four Library Checker samples, the page's x^6 example, and one long division
// (deg f = 2^16 + 5, deg g = 2^15) checked by f = q g + r with the trusted convolution.
#define main template_demo_main
#include "fps-division.cpp"
#undef main

#include <cstdio>
#include <random>

static pair<vector<int>, vector<int>> naive_divmod(vector<int> f, const vector<int>& g) {
    trim(f);
    int n = (int)f.size(), m = (int)g.size();
    if (n < m) return {{}, f};
    vector<long long> r(f.begin(), f.end()), q(n - m + 1, 0);
    long long lead_inv = mod_pow(g.back(), MOD - 2);
    for (int i = n - 1; i >= m - 1; --i) {
        long long c = r[i] * lead_inv % MOD;
        q[i - m + 1] = c;
        for (int j = 0; j < m; ++j) r[i - m + 1 + j] = ((r[i - m + 1 + j] - c * g[j]) % MOD + MOD) % MOD;
    }
    vector<int> qi(q.begin(), q.end()), ri(r.begin(), r.begin() + (m - 1));
    trim(qi);
    trim(ri);
    return {qi, ri};
}

int main() {
    using P = pair<vector<int>, vector<int>>;
    assert((poly_divmod({0, 0, 0, 0, 0, 0, 1}, {MOD - 1, MOD - 1, 1}) == P{{5, 3, 2, 1, 1}, {5, 8}}));
    assert((poly_divmod({1, 2, 3, 4}, {5, 6, 7, 8, 9}) == P{{}, {1, 2, 3, 4}}));
    assert((poly_divmod({1}, {1}) == P{{1}, {}}));
    assert((poly_divmod({1, 2, 3, 4}, {5, 6, 7}) == naive_divmod({1, 2, 3, 4}, {5, 6, 7})));
    assert((poly_divmod({}, {3, 1}) == P{{}, {}}));

    mt19937_64 rng(31337);
    auto rnd = [&](long long lo, long long hi) { return (int)(lo + (long long)(rng() % (unsigned long long)(hi - lo + 1))); };
    for (int it = 0; it < 4000; ++it) {
        int n = rnd(0, 60), m = it % 10 == 0 ? 1 : rnd(1, 60);
        int hi = it % 3 == 0 ? 3 : MOD - 1;
        vector<int> f(n), g(m);
        for (auto& x : f) x = rnd(0, hi);
        for (auto& x : g) x = rnd(0, hi);
        if (g.back() == 0) g.back() = 1;
        if (it % 9 == 0 && n > 0) f.back() = 0;                     // trailing zero: deg f < n - 1
        assert(poly_divmod(f, g) == naive_divmod(f, g));
    }

    int n = (1 << 16) + 6, m = (1 << 15) + 1;
    vector<int> f(n), g(m);
    for (auto& x : f) x = rnd(0, MOD - 1);
    for (auto& x : g) x = rnd(0, MOD - 1);
    f.back() = g.back() = 1;
    auto [q, r] = poly_divmod(f, g);
    assert((int)q.size() <= n - m + 1 && (int)r.size() < m);
    vector<int> back = convolution(q, g);
    back.resize(n);
    for (int i = 0; i < (int)r.size(); ++i) back[i] = (back[i] + r[i]) % MOD;
    assert(back == f);
    puts("fps-division: all tests passed");
    return 0;
}
