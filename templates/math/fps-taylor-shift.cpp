// Template: Taylor shift f(x) -> f(x + c) in one convolution
// Signal: "coefficients of f(x + c)", binomial sums sum_i a_i C(i, j) c^(i - j) for every j, building
//   prod (x + i) by doubling (Stirling numbers of the first kind), changing the sampling point of a polynomial.
// Assumes: 0-based coefficient vector a (a[i] is the coefficient of x^i), non-empty, size < MOD, entries
//   and c in [0, MOD) (a negative shift c is passed as MOD - |c|).
// Exposes: the NTT layer of ntt.cpp and taylor_shift(a, c) -> the n coefficients of f(x + c).
// Complexity: O(n log n) time (factorials plus one convolution of length about 2n); O(n) memory.
// Main trap: convolving a_i i! with c^k / k! without reversing one of them (that computes f evaluated
//   at a different shift), or forgetting the final division by j!.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/polynomial-fps/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/polynomial-fps/polynomialtaylorshift/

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

// ---- Taylor shift ----

// b_j = (1 / j!) sum_{i >= j} (a_i i!) (c^(i - j) / (i - j)!): a correlation, so reverse one side.
static vector<int> taylor_shift(const vector<int>& a, int c) {
    int n = (int)a.size();
    vector<int> fact(n, 1), ifact(n, 1);
    for (int i = 1; i < n; ++i) fact[i] = (int)(1LL * fact[i - 1] * i % MOD);
    ifact[n - 1] = mod_pow(fact[n - 1], MOD - 2);
    for (int i = n - 1; i > 0; --i) ifact[i - 1] = (int)(1LL * ifact[i] * i % MOD);
    vector<int> u(n), v(n);
    long long pw = 1;
    for (int i = 0; i < n; ++i) {
        u[n - 1 - i] = (int)(1LL * a[i] * fact[i] % MOD);         // reversed a_i i!
        v[i] = (int)(pw * ifact[i] % MOD);                        // c^i / i!
        pw = pw * c % MOD;
    }
    vector<int> w = convolution(u, v);                            // w[n-1-j] = j! b_j
    vector<int> b(n);
    for (int j = 0; j < n; ++j) b[j] = (int)(1LL * w[n - 1 - j] * ifact[j] % MOD);
    return b;
}

int main() {
    for (int x : taylor_shift({1, 2, 3, 4, 5}, 3)) cout << x << ' ';
    cout << '\n';                                                 // 547 668 309 64 5: f(3) = 547, leading 5
    return 0;
}
