// Template: polynomial division with remainder (reversal + FPS inverse)
// Signal: f = q g + r with deg r < deg g for long polynomials modulo 998244353; "f mod g" inside multipoint
//   evaluation, x^k mod the characteristic polynomial (Kitamasa), polynomial GCD steps.
// Assumes: 0-based coefficient vectors (f[i] is the coefficient of x^i), entries in [0, MOD); g is non-empty
//   with a nonzero leading coefficient g.back(); f may have trailing zeros; an empty vector is the zero
//   polynomial.
// Exposes: the NTT layer of ntt.cpp, fps_inv (from fps-inv-newton.cpp), trim(p), poly_divmod(f, g) ->
//   {q, r}, both with trailing zeros removed.
// Complexity: O(n log n) time for deg f = n (one inverse of length n - m + 1 and two products); O(n) memory.
// Main trap: inverting g instead of its reversal (the reversal has the nonzero constant term g.back()),
//   or keeping deg f - deg g + 2 quotient coefficients.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/polynomial-fps/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/polynomial-fps/divisionofpolynomials/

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

    vector<int> w(n / 2 + 1, 1);  // w[j] = wlen^j in the current stage, so each power is computed only once
    for (int len = 2; len <= n; len <<= 1) {
        int wlen = mod_pow(PRIMITIVE_ROOT, (MOD - 1) / len);
        if (invert) wlen = mod_pow(wlen, MOD - 2);
        for (int j = 1; j < len / 2; ++j) w[j] = static_cast<int>(1LL * w[j - 1] * wlen % MOD);

        for (int i = 0; i < n; i += len) {
            for (int j = 0; j < len / 2; ++j) {
                int u = a[i + j];
                int v = static_cast<int>(1LL * a[i + j + len / 2] * w[j] % MOD);
                a[i + j] = u + v;
                if (a[i + j] >= MOD) a[i + j] -= MOD;
                a[i + j + len / 2] = u - v;
                if (a[i + j + len / 2] < 0) a[i + j + len / 2] += MOD;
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

int main() {
    // x^6 = (x^2 - x - 1)(x^4 + x^3 + 2x^2 + 3x + 5) + (8x + 5)
    auto [q, r] = poly_divmod({0, 0, 0, 0, 0, 0, 1}, {MOD - 1, MOD - 1, 1});
    for (int x : q) cout << x << ' ';
    cout << '\n';                                                 // 5 3 2 1 1
    for (int x : r) cout << x << ' ';
    cout << '\n';                                                 // 5 8
    return 0;
}
