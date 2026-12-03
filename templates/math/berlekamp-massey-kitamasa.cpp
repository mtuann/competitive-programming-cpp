// Template: Berlekamp-Massey (shortest linear recurrence) + Kitamasa (k-th term) modulo a prime
// Signal: one sequence over a prime field: recover the shortest recurrence from its first terms,
//   or jump to a_k for huge k once the recurrence (order d up to a few thousand) is known.
// Assumes: terms indexed by value, a[0], a[1], ... (0-based vector); coefficients stored by lag,
//   c[1..d] in a vector of size d + 1 with c[0] = 0 unused, meaning
//   a[i] = c[1] a[i-1] + ... + c[d] a[i-d] for every i >= d.
//   MOD must be prime for berlekamp_massey (it divides); Kitamasa only adds and multiplies.
// Exposes: berlekamp_massey(a) -> c (minimal d); kitamasa_xk(c, k) -> p[0..d-1] with
//   x^k = p[0] + p[1] x + ... + p[d-1] x^(d-1) modulo x^d - c[1] x^(d-1) - ... - c[d];
//   kth_term(a, c, k) -> a[k] (needs a[0..d-1]).
// Complexity: berlekamp_massey O(n^2) time, O(n) memory on n terms;
//   kitamasa_xk / kth_term O(d^2 log k) time, O(d) memory.
// Main trap: berlekamp_massey needs at least 2d terms to pin down a recurrence of order d;
//   with fewer it returns *a* shortest recurrence of the prefix, not necessarily the true one.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/berlekamp-massey-kitamasa/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/berlekamp-massey-kitamasa/findlinearrecurrence/

#include <iostream>
#include <vector>

using namespace std;

static constexpr int MOD = 998244353;  // any prime below 2^30 (e.g. 1000000007) works

struct Mint {
    int v;
    Mint(long long x = 0) {
        x %= MOD;
        if (x < 0) x += MOD;
        v = static_cast<int>(x);
    }
    Mint& operator+=(const Mint& o) { v += o.v; if (v >= MOD) v -= MOD; return *this; }
    Mint& operator-=(const Mint& o) { v -= o.v; if (v < 0) v += MOD; return *this; }
    Mint& operator*=(const Mint& o) { v = static_cast<int>(1LL * v * o.v % MOD); return *this; }
    Mint pow(long long e) const {
        Mint r(1), b(*this);
        for (; e > 0; e >>= 1, b *= b) if (e & 1) r *= b;
        return r;
    }
    Mint inv() const { return pow(MOD - 2); }  // MOD prime, v != 0
};
inline Mint operator+(Mint a, const Mint& b) { return a += b; }
inline Mint operator-(Mint a, const Mint& b) { return a -= b; }
inline Mint operator*(Mint a, const Mint& b) { return a *= b; }

// Shortest recurrence of a[0..n-1]: returns c of size L + 1 (c[0] = 0), L minimal.
vector<Mint> berlekamp_massey(const vector<Mint>& a) {
    int n = static_cast<int>(a.size());
    vector<Mint> C(n + 1), B(n + 1);  // connection polynomials: C[0] = 1, C[j] = -c[j]
    C[0] = B[0] = 1;
    int L = 0, m = 1;                 // m = steps since B was saved
    Mint b = 1;                       // the discrepancy B had when it was saved
    for (int i = 0; i < n; ++i) {
        Mint d = 0;                   // discrepancy: what C predicts wrong at a[i]
        for (int j = 0; j <= L; ++j) d += C[j] * a[i - j];
        if (d.v == 0) { ++m; continue; }
        vector<Mint> T = C;
        Mint coef = d * b.inv();
        for (int j = m; j <= n; ++j) C[j] -= coef * B[j - m];  // cancels the discrepancy
        if (2 * L <= i) {             // the old length cannot work: grow it
            L = i + 1 - L;
            B = T;
            b = d;
            m = 1;
        } else {
            ++m;
        }
    }
    vector<Mint> c(L + 1);
    for (int j = 1; j <= L; ++j) c[j] = Mint(0) - C[j];
    return c;
}

// p * q modulo f(x) = x^d - c[1] x^(d-1) - ... - c[d]; p, q have degree < d.
vector<Mint> mul_mod(const vector<Mint>& p, const vector<Mint>& q, const vector<Mint>& c) {
    int d = static_cast<int>(c.size()) - 1;
    vector<Mint> prod(2 * d - 1);
    for (int i = 0; i < d; ++i)
        for (int j = 0; j < d; ++j) prod[i + j] += p[i] * q[j];
    for (int t = 2 * d - 2; t >= d; --t)           // x^t = x^(t-d) x^d = sum c[j] x^(t-j)
        for (int j = 1; j <= d; ++j) prod[t - j] += prod[t] * c[j];
    prod.resize(d);
    return prod;
}

// p * x modulo f(x): shift up, then fold the x^d term back.
vector<Mint> times_x(vector<Mint> p, const vector<Mint>& c) {
    int d = static_cast<int>(c.size()) - 1;
    Mint top = p[d - 1];
    for (int i = d - 1; i > 0; --i) p[i] = p[i - 1];
    p[0] = 0;
    for (int j = 1; j <= d; ++j) p[d - j] += top * c[j];
    return p;
}

// x^k modulo f(x), d >= 1: square-and-multiply from the highest bit of k.
vector<Mint> kitamasa_xk(const vector<Mint>& c, long long k) {
    int d = static_cast<int>(c.size()) - 1;
    vector<Mint> r(d);
    r[0] = 1;                                       // x^0
    int bit = 62;
    while (bit >= 0 && !((k >> bit) & 1)) --bit;
    for (; bit >= 0; --bit) {
        r = mul_mod(r, r, c);                       // x^e -> x^(2e)
        if ((k >> bit) & 1) r = times_x(r, c);      // x^(2e) -> x^(2e+1)
    }
    return r;
}

// a[k] for a[i] = sum c[j] a[i-j] (i >= d), given a[0..d-1].
Mint kth_term(const vector<Mint>& a, const vector<Mint>& c, long long k) {
    int d = static_cast<int>(c.size()) - 1;
    if (d == 0) return 0;                           // empty recurrence: every term is 0
    vector<Mint> p = kitamasa_xk(c, k);
    Mint ans = 0;
    for (int i = 0; i < d; ++i) ans += p[i] * a[i];  // a_k = sum p[i] a_i
    return ans;
}

int main() {
    // The page's worked example: a_n = a_{n-1} + a_{n-3}, starting 0, 1, 1.
    vector<Mint> a = {0, 1, 1, 1, 2, 3, 4, 6};
    vector<Mint> c = berlekamp_massey(a);
    cout << c.size() - 1;
    for (size_t j = 1; j < c.size(); ++j) cout << ' ' << c[j].v;
    cout << '\n';                                    // 3 1 0 1
    cout << kth_term(a, c, 12).v << '\n';            // 41
    return 0;
}
