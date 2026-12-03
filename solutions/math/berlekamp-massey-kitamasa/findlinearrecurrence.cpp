// Problem: Find Linear Recurrence
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/find_linear_recurrence
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/berlekamp-massey-kitamasa/findlinearrecurrence/
// Input: N, then a_0 .. a_{N-1} (0 <= N <= 10^4, 0 <= a_i < 998244353).
// Output: the minimal d, then c_1 .. c_d with a_i = sum c_j a_{i-j} (mod 998244353) for d <= i < N.
// Method: Berlekamp-Massey from templates/math/berlekamp-massey-kitamasa.cpp, O(N^2).

#include <iostream>
#include <vector>

using namespace std;

static constexpr int MOD = 998244353;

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
    Mint inv() const { return pow(MOD - 2); }
};
inline Mint operator-(Mint a, const Mint& b) { return a -= b; }
inline Mint operator*(Mint a, const Mint& b) { return a *= b; }

vector<Mint> berlekamp_massey(const vector<Mint>& a) {
    int n = static_cast<int>(a.size());
    vector<Mint> C(n + 1), B(n + 1);
    C[0] = B[0] = 1;
    int L = 0, m = 1;
    Mint b = 1;
    for (int i = 0; i < n; ++i) {
        Mint d = 0;
        for (int j = 0; j <= L; ++j) d += C[j] * a[i - j];
        if (d.v == 0) { ++m; continue; }
        vector<Mint> T = C;
        Mint coef = d * b.inv();
        for (int j = m; j <= n; ++j) C[j] -= coef * B[j - m];
        if (2 * L <= i) {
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

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<Mint> a(n);
    for (Mint& x : a) {
        long long v;
        cin >> v;
        x = Mint(v);
    }
    vector<Mint> c = berlekamp_massey(a);
    int d = static_cast<int>(c.size()) - 1;
    cout << d << '\n';
    for (int j = 1; j <= d; ++j) cout << c[j].v << (j == d ? "" : " ");
    cout << '\n';
    return 0;
}
