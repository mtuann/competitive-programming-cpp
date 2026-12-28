// Template: Bostan-Mori: the k-th coefficient of P(x) / Q(x), and the k-th term of a linear recurrence
// Signal: one far term (k up to 10^18) of a sequence with a rational generating function: a_k of
//   a_i = c_1 a_(i-1) + ... + c_d a_(i-d) with d up to about 10^5, tilings, walks counted by a fixed matrix.
// Assumes: 0-based coefficient vectors, entries in [0, MOD); q non-empty with q[0] != 0; 0 <= k <= 10^18;
//   for the recurrence, a = a_0..a_(d-1) and c = c_1..c_d (c[j - 1] is c_j), d >= 1.
// Exposes: the NTT layer of ntt.cpp (bostan_mori calls ntt directly), bostan_mori(p, q, k) -> [x^k] P / Q, and
//   linear_recurrence_kth(a, c, k) -> a_k.
// Complexity: O(d log d log k) time for deg Q = d (per halving of k: 2 forward and 2 inverse NTTs of length
//   about 2d; Q(-x) needs no transform of its own); O(d) memory.
// Main trap: taking the even part of P Q(-x) for odd k (it must be the odd part), or building P from the
//   first d terms without truncating A Q modulo x^d.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/polynomial-fps/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/berlekamp-massey-kitamasa/kthtermoflinearlyrecurrentsequence/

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

// ---- Bostan-Mori ----

// [x^k] P / Q. One round: P / Q = P(x) Q(-x) / (Q(x) Q(-x)), and Q(x) Q(-x) = V(x^2) is even,
// so [x^k] keeps only the part of U = P(x) Q(-x) with the parity of k: k -> k / 2.
// The values of Q(-x) at the roots are those of Q shifted by N / 2 (w^(N/2) = -1): 4 transforms per round.
static int bostan_mori(vector<int> p, vector<int> q, long long k) {
    assert(!q.empty() && q[0] != 0);
    while (k > 0 && !p.empty()) {
        int lu = (int)(p.size() + q.size() - 1), lv = (int)(2 * q.size() - 1), n = 2;
        while (n < max(lu, lv)) n <<= 1;
        p.resize(n);
        q.resize(n);
        ntt(p, false);
        ntt(q, false);
        vector<int> u(n), v(n);
        for (int t = 0; t < n; ++t) {
            long long qm = q[(t + n / 2) & (n - 1)];                                 // Q(-w^t) = Q(w^(t + n/2))
            u[t] = (int)(p[t] * qm % MOD);                                           // P(x) Q(-x)
            v[t] = (int)(q[t] * qm % MOD);                                           // Q(x) Q(-x)
        }
        ntt(u, true);
        ntt(v, true);
        p.clear();
        q.clear();
        for (int i = (int)(k & 1); i < lu; i += 2) p.push_back(u[i]);                // part of parity k
        for (int i = 0; i < lv; i += 2) q.push_back(v[i]);                           // V(x^2) -> V(x)
        k >>= 1;
    }
    if (p.empty()) return 0;
    return (int)(1LL * p[0] * mod_pow(q[0], MOD - 2) % MOD);
}

// a_k for a_i = c_1 a_(i-1) + ... + c_d a_(i-d): A(x) = P(x) / Q(x) with Q = 1 - c_1 x - ... - c_d x^d
// and P = (A Q) mod x^d.
static int linear_recurrence_kth(const vector<int>& a, const vector<int>& c, long long k) {
    int d = (int)c.size();
    vector<int> q(d + 1, 0);
    q[0] = 1;
    for (int j = 1; j <= d; ++j) q[j] = c[j - 1] ? MOD - c[j - 1] : 0;
    vector<int> p = convolution(a, q);
    p.resize(d);
    return bostan_mori(p, q, k);
}

int main() {
    // Fibonacci 1, 1, 2, 3, 5, 8, ...: a_i = a_(i-1) + a_(i-2), so a_5 = 8
    cout << linear_recurrence_kth({1, 1}, {1, 1}, 5) << '\n';     // 8
    cout << bostan_mori({1}, {1, MOD - 1, MOD - 1}, 5) << '\n';   // [x^5] 1 / (1 - x - x^2) = 8
    return 0;
}
