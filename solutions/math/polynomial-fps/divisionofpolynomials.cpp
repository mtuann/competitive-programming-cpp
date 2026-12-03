// Problem: Division of Polynomials
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/division_of_polynomials
// Topic: Polynomial / formal power series (https://mtuann.github.io/competitive-programming-cpp/topics/math/polynomial-fps/)
// Idea: reverse both polynomials: rev(q) = rev(f) / rev(g) modulo x^(N - M + 1), then r = f - q g.
// Code: templates/math/fps-division.cpp unchanged, then poly_divmod(f, g); empty q or r prints an empty line.

#include <algorithm>
#include <cassert>
#include <iostream>
#include <utility>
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

// ---- division with remainder (fps-division.cpp) ----

static void trim(vector<int>& p) {
    while (!p.empty() && p.back() == 0) p.pop_back();
}

// f = q g + r with deg r < deg g. rev(q) = rev(f) / rev(g) mod x^(n - m + 1).
static pair<vector<int>, vector<int>> poly_divmod(vector<int> f, const vector<int>& g) {
    assert(!g.empty() && g.back() != 0);
    trim(f);
    int n = (int)f.size(), m = (int)g.size();
    if (n < m) return {{}, f};                                    // deg f < deg g: q = 0
    int k = n - m + 1;                                            // number of quotient coefficients
    vector<int> fr(f.rbegin(), f.rbegin() + k), gr(g.rbegin(), g.rend());
    vector<int> q = convolution(fr, fps_inv(gr, k));
    q.resize(k);
    reverse(q.begin(), q.end());
    vector<int> r = convolution(q, g);                            // r = f - q g, only x^0 .. x^(m-2)
    r.resize(m - 1);
    for (int i = 0; i < m - 1; ++i) r[i] = (f[i] - r[i] + MOD) % MOD;
    trim(q);
    trim(r);
    return {q, r};
}

static void print_line(const vector<int>& p) {
    for (size_t i = 0; i < p.size(); ++i) cout << p[i] << (i + 1 < p.size() ? " " : "");
    cout << '\n';
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    cin >> n >> m;
    vector<int> f(n), g(m);
    for (int& x : f) cin >> x;
    for (int& x : g) cin >> x;
    auto [q, r] = poly_divmod(f, g);
    cout << q.size() << ' ' << r.size() << '\n';
    print_line(q);
    print_line(r);
    return 0;
}
