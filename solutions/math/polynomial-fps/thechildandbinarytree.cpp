// Problem: The Child and Binary Tree (Codeforces 438E)
// Judge: Codeforces
// Source URL: https://codeforces.com/problemset/problem/438/E
// Topic: Polynomial / formal power series (https://mtuann.github.io/competitive-programming-cpp/topics/math/polynomial-fps/)
// Idea: with C(x) = sum x^(c_i), the trees satisfy F = 1 + C F^2, so F = 2 / (1 + sqrt(1 - 4C)) (the root with constant 1, the other one has a pole); one sqrt and one inverse modulo x^(m+1).
// Code: templates/math/fps-log-exp-pow-sqrt.cpp unchanged (fps_sqrt, fps_inv), then main.

#include <algorithm>
#include <cassert>
#include <iostream>
#include <vector>

using namespace std;

// ---- NTT layer: copied unchanged from ntt.cpp ----

static constexpr int MOD = 998244353;
static constexpr int PRIMITIVE_ROOT = 3;

static int mod_pow(int a, long long e) {
    long long result = 1;
    long long base = a;
    while (e > 0) {
        if (e & 1LL) result = result * base % MOD;
        base = base * base % MOD;
        e >>= 1LL;
    }
    return static_cast<int>(result);
}

static void ntt(vector<int>& a, bool invert) {
    int n = static_cast<int>(a.size());

    for (int i = 1, j = 0; i < n; ++i) {
        int bit = n >> 1;
        for (; j & bit; bit >>= 1) j ^= bit;
        j ^= bit;
        if (i < j) swap(a[i], a[j]);
    }

    for (int len = 2; len <= n; len <<= 1) {
        int wlen = mod_pow(PRIMITIVE_ROOT, (MOD - 1) / len);
        if (invert) wlen = mod_pow(wlen, MOD - 2);

        for (int i = 0; i < n; i += len) {
            long long w = 1;
            for (int j = 0; j < len / 2; ++j) {
                int u = a[i + j];
                int v = static_cast<int>(a[i + j + len / 2] * w % MOD);
                a[i + j] = u + v;
                if (a[i + j] >= MOD) a[i + j] -= MOD;
                a[i + j + len / 2] = u - v;
                if (a[i + j + len / 2] < 0) a[i + j + len / 2] += MOD;
                w = w * wlen % MOD;
            }
        }
    }

    if (invert) {
        int inv_n = mod_pow(n, MOD - 2);
        for (int& x : a) x = static_cast<int>(1LL * x * inv_n % MOD);
    }
}

static vector<int> convolution(vector<int> a, vector<int> b) {
    int result_size = static_cast<int>(a.size() + b.size() - 1);
    int n = 1;
    while (n < result_size) n <<= 1;
    a.resize(n);
    b.resize(n);

    ntt(a, false);
    ntt(b, false);
    for (int i = 0; i < n; ++i) {
        a[i] = static_cast<int>(1LL * a[i] * b[i] % MOD);
    }
    ntt(a, true);
    a.resize(result_size);
    return a;
}

// ---- FPS inverse (fps-inv-newton.cpp) ----

// First n coefficients of 1 / A(x). Newton step: B <- B (2 - A B), correct modulo x^(2m).
static vector<int> fps_inv(const vector<int>& a, int n) {
    assert(n >= 1 && !a.empty() && a[0] != 0);
    vector<int> b = {mod_pow(a[0], MOD - 2)};                       // correct modulo x^1
    for (int m = 1; m < n; m <<= 1) {
        vector<int> f(a.begin(), a.begin() + min((int)a.size(), 2 * m));  // A mod x^(2m)
        vector<int> e = convolution(f, b);                           // A B = 1 + O(x^m)
        e.resize(2 * m);
        for (int& x : e) x = x ? MOD - x : 0;                        // -A B
        e[0] = (e[0] + 2) % MOD;                                     // 2 - A B
        b = convolution(b, e);
        b.resize(2 * m);                                             // correct modulo x^(2m)
    }
    b.resize(n);
    return b;
}

// ---- derivative, integral, log, exp, pow, sqrt ----

// A'(x): one coefficient shorter.
static vector<int> fps_deriv(const vector<int>& a) {
    vector<int> d(a.size() > 1 ? a.size() - 1 : 0);
    for (size_t i = 1; i < a.size(); ++i) d[i - 1] = (int)(1LL * a[i] * (long long)i % MOD);
    return d;
}

// The integral of A with constant term 0: one coefficient longer (needs a.size() < MOD).
static vector<int> fps_integ(const vector<int>& a) {
    int n = (int)a.size();
    vector<int> inv(n + 1, 1), r(n + 1, 0);
    for (int i = 2; i <= n; ++i) inv[i] = (int)(1LL * (MOD - MOD / i) * inv[MOD % i] % MOD);
    for (int i = 0; i < n; ++i) r[i + 1] = (int)(1LL * a[i] * inv[i + 1] % MOD);
    return r;
}

// log A mod x^n for a[0] = 1: the integral of A' / A.
static vector<int> fps_log(const vector<int>& a, int n) {
    assert(n >= 1 && !a.empty() && a[0] == 1);
    vector<int> f(a.begin(), a.begin() + min((int)a.size(), n));
    vector<int> d = fps_deriv(f);
    if (d.empty()) return vector<int>(n, 0);                       // A = 1 mod x^n
    vector<int> q = convolution(d, fps_inv(f, n - 1));
    q.resize(n - 1);
    return fps_integ(q);                                           // n coefficients
}

// exp A mod x^n for a[0] = 0. Newton step: G <- G (1 - log G + A), correct modulo x^(2m).
static vector<int> fps_exp(const vector<int>& a, int n) {
    assert(n >= 1 && (a.empty() || a[0] == 0));
    vector<int> g = {1};
    for (int m = 1; m < n; m <<= 1) {
        vector<int> l = fps_log(g, 2 * m);                         // log G mod x^(2m)
        for (int i = 0; i < 2 * m; ++i) {
            int ai = i < (int)a.size() ? a[i] : 0;
            l[i] = (ai - l[i] + MOD) % MOD;                        // A - log G
        }
        l[0] = (l[0] + 1) % MOD;                                   // 1 - log G + A
        g = convolution(g, l);
        g.resize(2 * m);
    }
    g.resize(n);
    return g;
}

// A^k mod x^n for any 0 <= k <= 10^18 (A^0 = 1, also for A = 0).
static vector<int> fps_pow(const vector<int>& a, long long k, int n) {
    vector<int> r(n, 0);
    if (k == 0) { r[0] = 1; return r; }
    int t = 0;                                                     // A = c x^t (1 + ...)
    while (t < (int)a.size() && t < n && a[t] == 0) ++t;
    if (t == n || t == (int)a.size() || (__int128)t * k >= n) return r;   // x^(t k) is past x^(n-1)
    int shift = (int)(t * k), len = n - shift;
    int c = a[t], cinv = mod_pow(c, MOD - 2);
    vector<int> b(len, 0);                                         // B = A / (c x^t), b[0] = 1
    for (int i = 0; i < len && t + i < (int)a.size(); ++i) b[i] = (int)(1LL * a[t + i] * cinv % MOD);
    vector<int> l = fps_log(b, len);
    long long km = k % MOD;                                        // k log B: k only modulo MOD
    for (int& x : l) x = (int)(x * km % MOD);
    vector<int> e = fps_exp(l, len);                               // B^k
    int ck = mod_pow(c, k);                                        // c^k: the full k
    for (int i = 0; i < len; ++i) r[shift + i] = (int)(1LL * e[i] * ck % MOD);
    return r;
}

// One x with x^2 = c (mod MOD) by Tonelli-Shanks, or -1 if c is not a square.
static int mod_sqrt(int c) {
    if (c == 0) return 0;
    if (mod_pow(c, (MOD - 1) / 2) != 1) return -1;                 // Euler's criterion
    int s = 0;
    long long q = MOD - 1;
    while (q % 2 == 0) q /= 2, ++s;
    int z = 2;
    while (mod_pow(z, (MOD - 1) / 2) == 1) ++z;                    // a non-square
    long long m = s, w = mod_pow(z, q), t = mod_pow(c, q), r = mod_pow(c, (q + 1) / 2);
    while (t != 1) {
        int i = 0;
        for (long long u = t; u != 1; u = u * u % MOD) ++i;        // order of t is 2^i
        long long b = w;
        for (long long j = 0; j < m - i - 1; ++j) b = b * b % MOD;
        m = i, w = b * b % MOD, t = t * w % MOD, r = r * b % MOD;
    }
    return (int)min(r, MOD - r);                                   // the smaller of the two roots
}

// One G with G^2 = A mod x^n, or an empty vector if there is none.
static vector<int> fps_sqrt(const vector<int>& a, int n) {
    int t = 0;
    while (t < (int)a.size() && t < n && a[t] == 0) ++t;
    if (t == n || t == (int)a.size()) return vector<int>(n, 0);   // A = 0 mod x^n
    if (t % 2 == 1) return {};                                    // odd lowest power: no root
    int rc = mod_sqrt(a[t]);
    if (rc < 0) return {};                                        // lowest coefficient not a square
    int len = n - t / 2, cinv = mod_pow(a[t], MOD - 2), inv2 = (MOD + 1) / 2;
    vector<int> b(len, 0);                                        // B = A / (c x^t), b[0] = 1
    for (int i = 0; i < len && t + i < (int)a.size(); ++i) b[i] = (int)(1LL * a[t + i] * cinv % MOD);
    vector<int> g = {1};
    for (int m = 1; m < len; m <<= 1) {                           // G <- (G + B / G) / 2 mod x^(2m)
        vector<int> f(b.begin(), b.begin() + min(len, 2 * m));
        vector<int> h = convolution(f, fps_inv(g, 2 * m));
        h.resize(2 * m);
        g.resize(2 * m);
        for (int i = 0; i < 2 * m; ++i) g[i] = (int)((g[i] + (long long)h[i]) * inv2 % MOD);
    }
    vector<int> r(n, 0);
    for (int i = 0; i < len; ++i) r[t / 2 + i] = (int)(1LL * g[i] * rc % MOD);
    return r;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    cin >> n >> m;
    vector<int> d(m + 1, 0);                                       // D = 1 - 4C modulo x^(m+1)
    d[0] = 1;
    for (int i = 0; i < n; ++i) {
        int c;
        cin >> c;
        if (c <= m) d[c] = MOD - 4;
    }
    vector<int> s = fps_sqrt(d, m + 1);                            // constant term 1 (mod_sqrt(1) = 1)
    s[0] = (s[0] + 1) % MOD;                                       // 1 + sqrt(1 - 4C)
    vector<int> f = fps_inv(s, m + 1);
    for (int i = 1; i <= m; ++i) cout << 2LL * f[i] % MOD << '\n';
    return 0;
}
