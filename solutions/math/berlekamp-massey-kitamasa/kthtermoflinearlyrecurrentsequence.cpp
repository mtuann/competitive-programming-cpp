// Problem: Kth term of Linearly Recurrent Sequence
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/kth_term_of_linearly_recurrent_sequence
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/berlekamp-massey-kitamasa/kthtermoflinearlyrecurrentsequence/
// Input: d k, then a_0 .. a_{d-1}, then c_1 .. c_d (1 <= d <= 10^5, 0 <= k <= 10^18), all modulo 998244353.
// Output: a_k for a_i = c_1 a_{i-1} + ... + c_d a_{i-d} (i >= d).
// Method: Kitamasa with fast polynomial arithmetic. The O(d^2 log k) template is far too slow at d = 10^5
//   (about 10^12 operations), so x^k mod f(x), f(x) = x^d - c_1 x^(d-1) - ... - c_d, is computed with
//   NTT products: one squaring and one division by f per bit of k, O(d log d log k) in total.
//   Division: rev(q) = rev(prod) * Q^(-1) mod x^(d-1), with Q(x) = 1 - c_1 x - ... - c_d x^d = rev(f)
//   inverted once by Newton's iteration; the remainder prod - q f has degree < d, so it can be computed
//   modulo x^L - 1 for any L >= d (a cyclic NTT of half the size).
//   Bostan-Mori (see the Polynomial / FPS page) is the other standard O(d log d log k) route.

#include <algorithm>
#include <cstdint>
#include <iostream>
#include <vector>

using namespace std;

static constexpr uint32_t MOD = 998244353;
static constexpr uint32_t G = 3;

static uint32_t mod_pow(uint64_t b, uint64_t e) {
    uint64_t r = 1;
    for (b %= MOD; e > 0; e >>= 1, b = b * b % MOD)
        if (e & 1) r = r * b % MOD;
    return static_cast<uint32_t>(r);
}

// In-place NTT on a power-of-two length (forward when !invert). Twiddles are cached per level.
static void ntt(vector<uint32_t>& a, bool invert) {
    static vector<uint32_t> cache[2][31];
    int n = static_cast<int>(a.size());
    for (int i = 1, j = 0; i < n; ++i) {
        int bit = n >> 1;
        for (; j & bit; bit >>= 1) j ^= bit;
        j ^= bit;
        if (i < j) swap(a[i], a[j]);
    }
    for (int len = 2, lg = 1; len <= n; len <<= 1, ++lg) {
        int half = len / 2;
        vector<uint32_t>& w = cache[invert][lg];
        if (w.empty()) {
            uint32_t wl = mod_pow(G, (MOD - 1) / len);
            if (invert) wl = mod_pow(wl, MOD - 2);
            w.assign(half, 1);
            for (int j = 1; j < half; ++j) w[j] = static_cast<uint32_t>(static_cast<uint64_t>(w[j - 1]) * wl % MOD);
        }
        for (int i = 0; i < n; i += len) {
            for (int j = 0; j < half; ++j) {
                uint32_t u = a[i + j];
                uint32_t v = static_cast<uint32_t>(static_cast<uint64_t>(a[i + j + half]) * w[j] % MOD);
                uint32_t s = u + v;
                a[i + j] = s >= MOD ? s - MOD : s;
                a[i + j + half] = u >= v ? u - v : u + MOD - v;
            }
        }
    }
    if (invert) {
        uint64_t inv_n = mod_pow(n, MOD - 2);
        for (uint32_t& x : a) x = static_cast<uint32_t>(x * inv_n % MOD);
    }
}

static int ceil_pow2(int n) {
    int p = 1;
    while (p < n) p <<= 1;
    return p;
}

// Linear product of a and b.
static vector<uint32_t> multiply(vector<uint32_t> a, vector<uint32_t> b) {
    int need = static_cast<int>(a.size() + b.size()) - 1;
    int n = ceil_pow2(need);
    a.resize(n);
    b.resize(n);
    ntt(a, false);
    ntt(b, false);
    for (int i = 0; i < n; ++i) a[i] = static_cast<uint32_t>(static_cast<uint64_t>(a[i]) * b[i] % MOD);
    ntt(a, true);
    a.resize(need);
    return a;
}

// Q^(-1) mod x^m by Newton's iteration g <- g (2 - Q g); needs Q[0] != 0.
static vector<uint32_t> inverse(const vector<uint32_t>& Q, int m) {
    vector<uint32_t> g = {mod_pow(Q[0], MOD - 2)};
    for (int t = 1; t < m; t <<= 1) {
        int t2 = 2 * t;
        vector<uint32_t> q(Q.begin(), Q.begin() + min<int>(t2, Q.size()));
        vector<uint32_t> e = multiply(q, g);  // Q g = 1 + O(x^t)
        e.resize(t2);
        for (uint32_t& x : e) x = x == 0 ? 0 : MOD - x;  // -Q g
        e[0] = (e[0] + 2) % MOD;                         // 2 - Q g
        g = multiply(g, e);
        g.resize(t2);
    }
    g.resize(m);
    return g;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int d;
    long long k;
    cin >> d >> k;
    vector<uint32_t> a(d), c(d + 1, 0);
    for (uint32_t& x : a) cin >> x;
    for (int j = 1; j <= d; ++j) cin >> c[j];

    if (k < d) {
        cout << a[k] << '\n';
        return 0;
    }
    if (d == 1) {  // a_k = c_1^k a_0
        cout << static_cast<uint64_t>(a[0]) * mod_pow(c[1], k) % MOD << '\n';
        return 0;
    }

    const int m = d - 1;                  // length of a quotient
    const int N2 = ceil_pow2(2 * d - 1);  // a full square fits without wrapping
    const int L = ceil_pow2(d);           // cyclic length for the remainder
    vector<uint32_t> f(d + 1), Q(d + 1);  // f = x^d - sum c_j x^(d-j), Q = rev(f)
    f[d] = 1;
    Q[0] = 1;
    for (int j = 1; j <= d; ++j) {
        f[d - j] = c[j] == 0 ? 0 : MOD - c[j];
        Q[j] = f[d - j];
    }
    vector<uint32_t> inv_hat = inverse(Q, m);
    inv_hat.resize(N2);
    ntt(inv_hat, false);
    vector<uint32_t> f_hat(L, 0);         // f modulo x^L - 1
    for (int i = 0; i <= d; ++i) f_hat[i % L] = (f_hat[i % L] + f[i]) % MOD;
    ntt(f_hat, false);

    auto square_mod = [&](const vector<uint32_t>& r) {
        vector<uint32_t> prod(r);
        prod.resize(N2);
        ntt(prod, false);
        for (uint32_t& x : prod) x = static_cast<uint32_t>(static_cast<uint64_t>(x) * x % MOD);
        ntt(prod, true);                  // degree <= 2d - 2
        vector<uint32_t> h(N2, 0);        // reversed top part: h[i] = prod[2d-2-i], i < m
        for (int i = 0; i < m; ++i) h[i] = prod[2 * d - 2 - i];
        ntt(h, false);
        for (int i = 0; i < N2; ++i) h[i] = static_cast<uint32_t>(static_cast<uint64_t>(h[i]) * inv_hat[i] % MOD);
        ntt(h, true);
        vector<uint32_t> q(L, 0);         // quotient, degree <= d - 2
        for (int i = 0; i < m; ++i) q[i] = h[m - 1 - i];
        ntt(q, false);
        for (int i = 0; i < L; ++i) q[i] = static_cast<uint32_t>(static_cast<uint64_t>(q[i]) * f_hat[i] % MOD);
        ntt(q, true);                     // q f modulo x^L - 1
        vector<uint32_t> res(d, 0);
        vector<uint32_t> fold(L, 0);      // prod modulo x^L - 1
        for (int i = 0; i <= 2 * d - 2; ++i) fold[i % L] = (fold[i % L] + prod[i]) % MOD;
        for (int i = 0; i < d; ++i) res[i] = fold[i] >= q[i] ? fold[i] - q[i] : fold[i] + MOD - q[i];
        return res;
    };
    auto times_x = [&](vector<uint32_t> r) {  // r x modulo f, O(d)
        uint64_t top = r[d - 1];
        for (int i = d - 1; i > 0; --i) r[i] = r[i - 1];
        r[0] = 0;
        for (int j = 1; j <= d; ++j) r[d - j] = static_cast<uint32_t>((r[d - j] + top * c[j]) % MOD);
        return r;
    };

    // Start from the longest prefix e of k's bits with e < d: x^e needs no reduction,
    // which skips about log2(d) squarings (17 of 60 at d = 10^5).
    int bit = 62;
    while (!((k >> bit) & 1)) --bit;
    long long e = 0;
    while (bit >= 0 && ((e << 1) | ((k >> bit) & 1)) < d) e = (e << 1) | ((k >> bit--) & 1);
    vector<uint32_t> r(d, 0);
    r[e] = 1;
    for (; bit >= 0; --bit) {
        r = square_mod(r);
        if ((k >> bit) & 1) r = times_x(r);
    }
    uint64_t ans = 0;
    for (int i = 0; i < d; ++i) ans = (ans + static_cast<uint64_t>(r[i]) * a[i]) % MOD;
    cout << ans << '\n';
    return 0;
}
