// Problem: T - Fibonacci (フィボナッチ), Typical DP Contest
// Judge: AtCoder
// Source URL: https://atcoder.jp/contests/tdpc/tasks/tdpc_fibonacci
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/berlekamp-massey-kitamasa/tdpcfibonacci/
// Input: K N (2 <= K <= 1000, 1 <= N <= 10^9). a_1 = ... = a_K = 1, a_i = a_{i-1} + ... + a_{i-K} (i > K).
// Output: a_N modulo 1000000007.
// Method: Kitamasa from templates/math/berlekamp-massey-kitamasa.cpp, O(K^2 log N).
// The statement counts from a_1; the template counts from a_0, so b_i = a_{i+1} and the answer is b_{N-1}.

#include <iostream>
#include <vector>

using namespace std;

static constexpr int MOD = 1000000007;

struct Mint {
    int v;
    Mint(long long x = 0) {
        x %= MOD;
        if (x < 0) x += MOD;
        v = static_cast<int>(x);
    }
    Mint& operator+=(const Mint& o) { v += o.v; if (v >= MOD) v -= MOD; return *this; }
    Mint& operator*=(const Mint& o) { v = static_cast<int>(1LL * v * o.v % MOD); return *this; }
};
inline Mint operator*(Mint a, const Mint& b) { return a *= b; }

vector<Mint> mul_mod(const vector<Mint>& p, const vector<Mint>& q, const vector<Mint>& c) {
    int d = static_cast<int>(c.size()) - 1;
    vector<Mint> prod(2 * d - 1);
    for (int i = 0; i < d; ++i)
        for (int j = 0; j < d; ++j) prod[i + j] += p[i] * q[j];
    for (int t = 2 * d - 2; t >= d; --t)
        for (int j = 1; j <= d; ++j) prod[t - j] += prod[t] * c[j];
    prod.resize(d);
    return prod;
}

vector<Mint> times_x(vector<Mint> p, const vector<Mint>& c) {
    int d = static_cast<int>(c.size()) - 1;
    Mint top = p[d - 1];
    for (int i = d - 1; i > 0; --i) p[i] = p[i - 1];
    p[0] = 0;
    for (int j = 1; j <= d; ++j) p[d - j] += top * c[j];
    return p;
}

vector<Mint> kitamasa_xk(const vector<Mint>& c, long long k) {
    int d = static_cast<int>(c.size()) - 1;
    vector<Mint> r(d);
    r[0] = 1;
    int bit = 62;
    while (bit >= 0 && !((k >> bit) & 1)) --bit;
    for (; bit >= 0; --bit) {
        r = mul_mod(r, r, c);
        if ((k >> bit) & 1) r = times_x(r, c);
    }
    return r;
}

int main() {
    int K;
    long long N;
    cin >> K >> N;
    vector<Mint> c(K + 1, Mint(1)), b(K, Mint(1));  // c[1..K] = 1; b_0..b_{K-1} = a_1..a_K = 1
    c[0] = 0;
    vector<Mint> p = kitamasa_xk(c, N - 1);          // a_N = b_{N-1}
    Mint ans = 0;
    for (int i = 0; i < K; ++i) ans += p[i] * b[i];
    cout << ans.v << '\n';
    return 0;
}
