// Template: multipoint evaluation and fast interpolation (subproduct tree)
// Signal: the values of one polynomial of degree about 10^5 at about 10^5 arbitrary points, or the
//   coefficients of the polynomial through about 10^5 given points, modulo 998244353.
// Assumes: 0-based coefficient vectors, entries in [0, MOD); points 0-based in input order, values in
//   [0, MOD); interpolate needs pairwise distinct points.
// Exposes: the NTT layer of ntt.cpp, fps_inv, trim, poly_divmod (from fps-division.cpp), fps_deriv, and
//   SubproductTree tree(xs) with tree.evaluate(f) -> f(x_i) for every i, tree.interpolate(ys) -> the
//   n coefficients of the polynomial of degree < n with value y_i at x_i.
// Complexity: O(n log^2 n) time for n points (a remainder or product at every node of a tree of depth
//   log n); O(n log n) memory for the tree. Nodes of at most 32 points evaluate by Horner's rule.
// Main trap: interpolating with y_i instead of y_i / M'(x_i). Reducing f modulo the root product first is
//   not needed for correctness (f mod t[child] is right for any f) but keeps the cost when deg f >> n.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/polynomial-fps/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/polynomial-fps/multipointevaluation/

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

// ---- subproduct tree ----

static vector<int> fps_deriv(const vector<int>& a) {
    vector<int> d(a.size() > 1 ? a.size() - 1 : 0);
    for (size_t i = 1; i < a.size(); ++i) d[i - 1] = (int)(1LL * a[i] * (long long)i % MOD);
    return d;
}

struct SubproductTree {
    int n;
    vector<int> xs;
    vector<vector<int>> t;                                        // t[v] = prod (x - x_i) over node v

    explicit SubproductTree(const vector<int>& points) : n((int)points.size()), xs(points), t(4 * max(n, 1)) {
        if (n > 0) build(1, 0, n);
    }

    void build(int v, int l, int r) {
        if (r - l == 1) {
            t[v] = {xs[l] ? MOD - xs[l] : 0, 1};                  // x - x_l
            return;
        }
        int mid = (l + r) / 2;
        build(2 * v, l, mid);
        build(2 * v + 1, mid, r);
        t[v] = convolution(t[2 * v], t[2 * v + 1]);
    }

    // f(x_i) for every point: f mod t[v] has the same values on the points of v.
    vector<int> evaluate(const vector<int>& f) const {
        vector<int> out(n);
        if (n > 0) eval_rec(1, 0, n, poly_divmod(f, t[1]).second, out);
        return out;
    }

    void eval_rec(int v, int l, int r, const vector<int>& f, vector<int>& out) const {
        if (r - l <= 32) {                                        // deg f < r - l: Horner per point
            for (int i = l; i < r; ++i) {
                long long s = 0;
                for (int j = (int)f.size() - 1; j >= 0; --j) s = (s * xs[i] + f[j]) % MOD;
                out[i] = (int)s;
            }
            return;
        }
        int mid = (l + r) / 2;
        eval_rec(2 * v, l, mid, poly_divmod(f, t[2 * v]).second, out);
        eval_rec(2 * v + 1, mid, r, poly_divmod(f, t[2 * v + 1]).second, out);
    }

    // Lagrange: f = sum w_i M(x) / (x - x_i) with w_i = y_i / M'(x_i), summed up the tree.
    vector<int> interpolate(const vector<int>& ys) const {
        if (n == 0) return {};
        vector<int> w = evaluate(fps_deriv(t[1]));                // M'(x_i) = prod_{j != i} (x_i - x_j)
        for (int i = 0; i < n; ++i) w[i] = (int)(1LL * ys[i] * mod_pow(w[i], MOD - 2) % MOD);
        vector<int> f = combine(1, 0, n, w);
        f.resize(n);
        return f;
    }

    vector<int> combine(int v, int l, int r, const vector<int>& w) const {
        if (r - l == 1) return {w[l]};
        int mid = (l + r) / 2;
        vector<int> a = convolution(combine(2 * v, l, mid, w), t[2 * v + 1]);
        vector<int> b = convolution(combine(2 * v + 1, mid, r, w), t[2 * v]);
        if (a.size() < b.size()) a.resize(b.size());
        for (size_t i = 0; i < b.size(); ++i) a[i] = (a[i] + b[i]) % MOD;
        return a;
    }
};

int main() {
    SubproductTree tree({5, 6, 7, 8, 9});
    for (int y : tree.evaluate({1, 2, 3, 4})) cout << y << ' ';
    cout << '\n';                                                 // 586 985 1534 2257 3178
    for (int c : tree.interpolate({586, 985, 1534, 2257, 3178})) cout << c << ' ';
    cout << '\n';                                                 // 1 2 3 4 0
    return 0;
}
