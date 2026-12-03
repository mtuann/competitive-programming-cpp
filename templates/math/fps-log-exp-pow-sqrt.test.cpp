// Stress test: fps_log, fps_exp, fps_pow and fps_sqrt against O(n^2) references on random small series:
//   log by i b_i = i a_i - sum_(j<i) j b_j a_(i-j); exp by i g_i = sum_(j<=i) j a_j g_(i-j);
//   pow by binary exponentiation with truncated schoolbook products (k up to 10^18, leading zeros, A = 0,
//   k = 0, k = MOD, k = MOD - 1); sqrt checked by squaring, and "no root" checked against the rule
//   (odd lowest power, or a lowest coefficient that is not a square). Long identities (n = 2^14 + 1):
//   exp(log A) = A, pow(A, 3) = A A A, sqrt(A)^2 = A.
#define main template_demo_main
#include "fps-log-exp-pow-sqrt.cpp"
#undef main

#include <cstdio>
#include <random>

static vector<int> mul_trunc(const vector<int>& a, const vector<int>& b, int n) {
    vector<long long> c(n, 0);
    for (int i = 0; i < (int)a.size() && i < n; ++i)
        for (int j = 0; j < (int)b.size() && i + j < n; ++j) c[i + j] = (c[i + j] + 1LL * a[i] * b[j]) % MOD;
    return vector<int>(c.begin(), c.end());
}
static int coef(const vector<int>& a, int i) { return i < (int)a.size() ? a[i] : 0; }
static long long inv_of(long long x) { return mod_pow((int)x, MOD - 2); }

static vector<int> naive_log(const vector<int>& a, int n) {
    vector<long long> b(n, 0);
    for (int i = 1; i < n; ++i) {
        long long s = 1LL * i * coef(a, i) % MOD;
        for (int j = 1; j < i; ++j) s = (s - 1LL * j * b[j] % MOD * coef(a, i - j)) % MOD;
        b[i] = (s + MOD) % MOD * inv_of(i) % MOD;
    }
    return vector<int>(b.begin(), b.end());
}
static vector<int> naive_exp(const vector<int>& a, int n) {
    vector<long long> g(n, 0);
    g[0] = 1;
    for (int i = 1; i < n; ++i) {
        long long s = 0;
        for (int j = 1; j <= i; ++j) s = (s + 1LL * j * coef(a, j) % MOD * g[i - j]) % MOD;
        g[i] = s * inv_of(i) % MOD;
    }
    return vector<int>(g.begin(), g.end());
}
static vector<int> naive_pow(vector<int> a, long long k, int n) {
    vector<int> r(n, 0), base = a;
    r[0] = 1;
    base.resize(n);
    while (k > 0) {
        if (k & 1) r = mul_trunc(r, base, n);
        base = mul_trunc(base, base, n);
        k >>= 1;
    }
    return r;
}
static bool root_exists(const vector<int>& a, int n) {
    int t = 0;
    while (t < n && coef(a, t) == 0) ++t;
    if (t == n) return true;
    return t % 2 == 0 && mod_pow(coef(a, t), (MOD - 1) / 2) == 1;
}

int main() {
    assert((fps_exp({0, 1}, 4) == vector<int>{1, 1, 499122177, 166374059}));
    assert((fps_log({1, 1, 499122179, 166374064, 291154613}, 5) == vector<int>{0, 1, 2, 3, 4}));
    assert((fps_exp({0, 1, 2, 3, 4}, 5) == vector<int>{1, 1, 499122179, 166374064, 291154613}));
    assert((fps_pow({0, 0, 9, 12}, 3, 4) == vector<int>{0, 0, 0, 0}));
    assert((fps_pow({1, 1}, 2, 2) == vector<int>{1, 2}));
    assert((fps_pow({0, 0}, 0, 2) == vector<int>{1, 0}));
    assert((fps_sqrt({0, 0, 9, 12}, 4) == vector<int>{0, 3, 2, 332748117}));
    assert(fps_sqrt({0, 0, 10, 12}, 4).empty());                    // 10 is not a square modulo MOD
    assert(fps_sqrt({0, 5}, 2).empty());                            // odd lowest power
    assert((fps_sqrt({0, 5}, 1) == vector<int>{0}));                // 0 mod x^1
    assert(mod_sqrt(4) == 2 && mod_sqrt(0) == 0 && mod_sqrt(10) == -1);

    mt19937_64 rng(777);
    auto rnd = [&](long long lo, long long hi) { return (long long)(lo + (long long)(rng() % (unsigned long long)(hi - lo + 1))); };
    auto rand_vec = [&](int len, int it) {
        vector<int> a(len);
        for (auto& x : a) x = (int)(it % 3 == 0 ? rnd(0, 3) : it % 5 == 0 ? rnd(MOD - 3, MOD - 1) : rnd(0, MOD - 1));
        return a;
    };
    for (int it = 0; it < 1500; ++it) {
        int n = (int)rnd(1, 50);
        vector<int> a = rand_vec((int)rnd(1, 60), it);
        a[0] = 1;
        assert(fps_log(a, n) == naive_log(a, n));
        a[0] = 0;
        assert(fps_exp(a, n) == naive_exp(a, n));
    }
    for (int it = 0; it < 1500; ++it) {
        int n = (int)rnd(1, 30);
        vector<int> a = rand_vec((int)rnd(1, 35), it);
        int zeros = (int)rnd(0, 6);
        for (int i = 0; i < zeros && i < (int)a.size(); ++i) a[i] = 0;
        if (it % 50 == 0) fill(a.begin(), a.end(), 0);
        long long k = it % 4 == 0 ? rnd(0, 1000000000000000000LL) : it % 4 == 1 ? rnd(0, 40)
                    : it % 4 == 2 ? MOD - 1 + rnd(0, 2) : (long long)MOD * rnd(1, 5) + rnd(-1, 1);
        assert(fps_pow(a, k, n) == naive_pow(a, k, n));

        vector<int> s = fps_sqrt(a, n);
        if (s.empty()) {
            assert(!root_exists(a, n));
        } else {
            assert(root_exists(a, n) && (int)s.size() == n);
            vector<int> want(a.begin(), a.begin() + min(n, (int)a.size()));
            want.resize(n);
            assert(mul_trunc(s, s, n) == want);
        }
        vector<int> g = rand_vec(n, it);                                // a square by construction
        for (int i = 0; i < zeros && i < n; ++i) g[i] = 0;
        vector<int> sq = mul_trunc(g, g, n), r = fps_sqrt(sq, n);
        assert(!r.empty() && mul_trunc(r, r, n) == sq);
    }

    int n = (1 << 14) + 1;
    vector<int> a = rand_vec(n, 1);
    a[0] = 1;
    assert(fps_exp(fps_log(a, n), n) == a);
    vector<int> c3 = convolution(a, a);
    c3.resize(n);
    c3 = convolution(c3, a);
    c3.resize(n);
    assert(fps_pow(a, 3, n) == c3);
    vector<int> s = fps_sqrt(a, n), s2 = convolution(s, s);
    s2.resize(n);
    if (!s.empty()) assert(s2 == a);
    assert(fps_pow({0, 1}, 1000000000000000000LL, 5) == vector<int>(5, 0));
    assert(fps_pow({0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4, 1}, 1000000000000000000LL, 12) == vector<int>(12, 0));   // t k = 10^19 overflows 64 bits
    puts("fps-log-exp-pow-sqrt: all tests passed");
    return 0;
}
