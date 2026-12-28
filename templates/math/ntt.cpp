// Template: NTT convolution (exact, modulo 998244353)
// Signal: convolution / polynomial product whose answer is asked modulo 998244353, or exact
//   integer coefficients below 998244353 (counts, indicator correlations).
// Assumes: coefficient vectors are 0-based (a[i] is the coefficient of x^i), both non-empty, with
//   entries in [0, MOD); |a| + |b| - 1 <= 2^23 (MOD - 1 = 119 * 2^23); 3 is a primitive root mod MOD.
// Exposes: ntt(a, invert) on a power-of-two length, convolution(a, b) -> vector<int> modulo MOD.
// Complexity: O(N log N) time with N = the smallest power of two >= |a| + |b| - 1;
//   O(N) memory (two int arrays of N entries, one of N / 2 for the roots of a stage).
// Main trap: copying it to a modulus without a large power of two in MOD - 1 (10^9 + 7 has only 2^1),
//   or forgetting the inverse root / the final multiplication by n^(-1).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/fft-ntt/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/fft-ntt/convolution/

#include <iostream>
#include <vector>

using namespace std;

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

int main() {
    vector<int> a = {1, 2, 3};
    vector<int> b = {4, 5};
    vector<int> c = convolution(a, b);
    for (int x : c) {
        cout << x << ' ';
    }
    cout << '\n';
    return 0;
}
