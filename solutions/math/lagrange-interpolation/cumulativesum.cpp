// Problem: Cumulative Sum
// Judge: AtCoder ABC 208 F
// Source URL: https://atcoder.jp/contests/abc208/tasks/abc208_f
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/lagrange-interpolation/cumulativesum/
// Limits: 0 <= N <= 1e18, 0 <= M <= 30, 1 <= K <= 2.5e6; f(0, m) = 0, f(n, 0) = n^K,
//   f(n, m) = f(n - 1, m) + f(n, m - 1); print f(N, M) mod 1e9+7. 2 s, 1024 MB.
// For fixed m, f(n, m) is a polynomial in n of degree K + m (each prefix sum raises the degree by
// one). Compute y[n] = f(n, M) for n = 0..d, d = K + M, with M prefix-sum passes over one row, then
// evaluate at N with lagrange_consecutive (N is reduced modulo MOD inside). O(d * M) time, O(d) memory.

#include <iostream>
#include <vector>

using namespace std;

const long long MOD = 1'000'000'007;

long long power(long long b, long long e) {
    long long r = 1;
    b %= MOD;
    if (b < 0) b += MOD;
    for (; e > 0; e >>= 1, b = b * b % MOD)
        if (e & 1) r = r * b % MOD;
    return r;
}

// f(x) mod MOD from y[i] = f(i), i = 0..d.
long long lagrange_consecutive(const vector<long long>& y, long long x) {
    int d = (int)y.size() - 1;
    x %= MOD;
    if (x <= d) return y[x];  // x is one of the points
    vector<long long> pre(d + 2), suf(d + 2), ifact(d + 1);
    pre[0] = 1;  // pre[i] = (x - 0)(x - 1)...(x - (i - 1))
    for (int i = 0; i <= d; ++i) pre[i + 1] = pre[i] * (x - i) % MOD;
    suf[d + 1] = 1;  // suf[i] = (x - i)(x - (i + 1))...(x - d)
    for (int i = d; i >= 0; --i) suf[i] = suf[i + 1] * (x - i) % MOD;
    long long fact = 1;
    for (int i = 1; i <= d; ++i) fact = fact * i % MOD;
    ifact[d] = power(fact, MOD - 2);  // 1 / d!, then 1 / (i - 1)! = i / i!
    for (int i = d; i > 0; --i) ifact[i - 1] = ifact[i] * i % MOD;
    long long res = 0;
    for (int i = 0; i <= d; ++i) {
        // term i = y[i] * prod_{j != i} (x - j) / (i! * (d - i)! * (-1)^(d - i))
        long long term = y[i] % MOD * pre[i] % MOD * suf[i + 1] % MOD;
        term = term * ifact[i] % MOD * ifact[d - i] % MOD;
        if ((d - i) % 2 == 1) term = (MOD - term) % MOD;
        res = (res + term) % MOD;
    }
    return res;
}

int main() {
    long long N;
    int M, K;
    cin >> N >> M >> K;
    int d = K + M;
    vector<long long> y(d + 1);
    y[0] = 0;
    for (int n = 1; n <= d; ++n) y[n] = power(n, K);           // row m = 0
    for (int m = 1; m <= M; ++m)                                // row m = prefix sums of row m - 1
        for (int n = 1; n <= d; ++n) y[n] = (y[n] + y[n - 1]) % MOD;
    cout << lagrange_consecutive(y, N) << '\n';
}
