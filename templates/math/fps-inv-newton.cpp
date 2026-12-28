// Template: formal power series inverse modulo x^n (Newton doubling over the NTT)
// Signal: "the first n coefficients of 1 / A(x)" modulo 998244353, or any FPS routine that divides by a
//   series (log, polynomial division, partition numbers 1 / prod(1 - x^k), Bernoulli numbers x / (e^x - 1)).
// Assumes: coefficient vectors are 0-based (a[i] is the coefficient of x^i), entries in [0, MOD), a[0] != 0,
//   n >= 1; a may be shorter or longer than n (missing coefficients are 0, extra ones are ignored).
// Exposes: mod_pow, ntt, convolution (copied unchanged from ntt.cpp) and fps_inv(a, n) -> b with
//   A(x) B(x) = 1 mod x^n, b of size n.
// Complexity: O(n log n) time: the step from m to 2m costs O(m log m) and the lengths double, so the
//   total is a geometric sum (about twice the last step); O(n) memory.
// Main trap: using only the first m coefficients of A in the step from m to 2m (it needs 2m), or a[0] = 0.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/polynomial-fps/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/polynomial-fps/invofformalpowerseries/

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

int main() {
    vector<int> a = {1, MOD - 1, MOD - 1};   // 1 - x - x^2
    for (int x : fps_inv(a, 8)) cout << x << ' ';
    cout << '\n';                            // 1 1 2 3 5 8 13 21: the Fibonacci numbers
    return 0;
}
