// Stress test: fwht_xor against its definition sum (-1)^popcount(u & s) a[s]; fwht_or / fwht_and against the
// subset / superset sums; xor / or / and_convolution against the O(n^2) definitions modulo 998244353 for every
// length 1..2^8, with small, negative and full-range values; every inverse undoes its forward transform;
// transforming twice by fwht_xor multiplies by n; inputs of any length (3, 5, 6, 100, different lengths)
// padded to the next power of two; all-equal arrays; the demo example for all three operations.
#define main template_demo_main
#include "fwht-xor-convolution.cpp"
#undef main

#include <random>

mt19937_64 rng(20261203);
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

int main() {
    {
        vector<Mint> c = xor_convolution({1, 2, 3, 4}, {4, 3, 2, 1});
        int want[] = {20, 22, 28, 30};
        for (int i = 0; i < 4; ++i) assert(c[i].value == want[i]);
        vector<Mint> a = {1, 2, 3, 4};
        fwht_xor(a, false);
        int ahat[] = {10, MOD - 2, MOD - 4, 0};  // the page's worked example: 10 -2 -4 0
        for (int i = 0; i < 4; ++i) assert(a[i].value == ahat[i]);
    }
    {
        // the demo for OR and AND (the page's counterexample: zeta-multiply-Mobius gives 4 17 20 59)
        vector<Mint> o = or_convolution({1, 2, 3, 4}, {4, 3, 2, 1});
        vector<Mint> d = and_convolution({1, 2, 3, 4}, {4, 3, 2, 1});
        int wo[] = {4, 17, 20, 59}, wd[] = {59, 20, 17, 4};
        for (int i = 0; i < 4; ++i) assert(o[i].value == wo[i] && d[i].value == wd[i]);
    }
    {
        // n = 1: the transform is the identity, c[0] = a[0] * b[0]
        vector<Mint> c = xor_convolution({7}, {MOD - 1});
        assert(c.size() == 1 && c[0].value == MOD - 7);
    }
    {
        // all ones of length 2^k: every xor value is hit 2^k times
        for (int k = 0; k <= 10; ++k) {
            int n = 1 << k;
            vector<Mint> c = xor_convolution(vector<Mint>(n, 1), vector<Mint>(n, 1));
            for (int i = 0; i < n; ++i) assert(c[i].value == n);
        }
    }
    {
        // lengths that are not powers of two: the helpers pad with zeros; the result has length 2^k
        int lens[][2] = {{3, 3}, {5, 5}, {6, 2}, {1, 7}, {100, 37}, {0, 4}};
        for (auto& L : lens) {
            vector<Mint> a(L[0]), b(L[1]);
            for (auto& x : a) x = Mint(rnd(-5, 5));
            for (auto& x : b) x = Mint(rnd(-5, 5));
            size_t n = 1;
            while (n < a.size() || n < b.size()) n <<= 1;
            vector<Mint> wx(n, 0), wo(n, 0), wd(n, 0);
            for (size_t i = 0; i < a.size(); ++i)
                for (size_t j = 0; j < b.size(); ++j) {
                    wx[i ^ j] += a[i] * b[j];
                    wo[i | j] += a[i] * b[j];
                    wd[i & j] += a[i] * b[j];
                }
            vector<Mint> gx = xor_convolution(a, b), go = or_convolution(a, b), gd = and_convolution(a, b);
            assert(gx.size() == n && go.size() == n && gd.size() == n);
            for (size_t i = 0; i < n; ++i)
                assert(gx[i].value == wx[i].value && go[i].value == wo[i].value && gd[i].value == wd[i].value);
        }
    }
    for (int it = 0; it < 800; ++it) {
        int n = 1 << (int)rnd(0, 8);
        long long V = it % 3 == 0 ? 3 : it % 3 == 1 ? MOD - 1 : 1;
        vector<Mint> a(n), b(n);
        for (auto& x : a) x = Mint(rnd(-V, V));
        for (auto& x : b) x = Mint(rnd(-V, V));
        // the transform matches its definition
        vector<Mint> ta = a;
        fwht_xor(ta, false);
        for (int u = 0; u < n; ++u) {
            Mint s = 0;
            for (int j = 0; j < n; ++j) s += __builtin_popcount(u & j) % 2 ? Mint(0) - a[j] : a[j];
            assert(ta[u].value == s.value);
        }
        // transforming twice multiplies by n
        vector<Mint> tt = ta;
        fwht_xor(tt, false);
        for (int i = 0; i < n; ++i) assert(tt[i].value == (a[i] * Mint(n)).value);
        // convolution vs the definition
        vector<Mint> want(n, 0);
        for (int i = 0; i < n; ++i)
            for (int j = 0; j < n; ++j) want[i ^ j] += a[i] * b[j];
        vector<Mint> got = xor_convolution(a, b);
        for (int i = 0; i < n; ++i) assert(got[i].value == want[i].value);
        // the inverse undoes the forward transform
        fwht_xor(ta, true);
        for (int i = 0; i < n; ++i) assert(ta[i].value == a[i].value);
        // OR / AND transforms match the subset / superset sums, and their inverses undo them
        vector<Mint> zo = a, zd = a;
        fwht_or(zo, false);
        fwht_and(zd, false);
        for (int u = 0; u < n; ++u) {
            Mint so = 0, sd = 0;
            for (int s2 = 0; s2 < n; ++s2) {
                if ((s2 & u) == s2) so += a[s2];
                if ((s2 & u) == u) sd += a[s2];
            }
            assert(zo[u].value == so.value && zd[u].value == sd.value);
        }
        fwht_or(zo, true);
        fwht_and(zd, true);
        for (int i = 0; i < n; ++i) assert(zo[i].value == a[i].value && zd[i].value == a[i].value);
        // OR / AND convolution vs the definition
        vector<Mint> wo(n, 0), wd(n, 0);
        for (int i = 0; i < n; ++i)
            for (int j = 0; j < n; ++j) {
                wo[i | j] += a[i] * b[j];
                wd[i & j] += a[i] * b[j];
            }
        vector<Mint> go = or_convolution(a, b), gd = and_convolution(a, b);
        for (int i = 0; i < n; ++i) assert(go[i].value == wo[i].value && gd[i].value == wd[i].value);
    }
    cout << "ok\n";
    return 0;
}
