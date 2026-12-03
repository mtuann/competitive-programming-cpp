// Problem: Kth term of Linearly Recurrent Sequence
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/kth_term_of_linearly_recurrent_sequence
// Topic: Polynomial / formal power series (https://mtuann.github.io/competitive-programming-cpp/topics/math/polynomial-fps/)
// Idea: A(x) = P(x) / Q(x) with Q = 1 - c_1 x - ... - c_d x^d, P = A Q mod x^d; Bostan-Mori halves k with P(x) Q(-x) / Q(x) Q(-x).
// Code: templates/math/fps-bostan-mori.cpp unchanged, then linear_recurrence_kth(a, c, k).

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
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int d;
    long long k;
    cin >> d >> k;
    vector<int> a(d), c(d);
    for (int& x : a) cin >> x;
    for (int& x : c) cin >> x;
    cout << linear_recurrence_kth(a, c, k) << '\n';
    return 0;
}
