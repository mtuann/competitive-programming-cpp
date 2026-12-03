// Problem: The Sum of the k-th Powers
// Judge: Codeforces 622F
// Source URL: https://codeforces.com/problemset/problem/622/F
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/lagrange-interpolation/thesumofthekthpowers/
// Limits: 1 <= n <= 1e9, 0 <= k <= 1e6; print (1^k + 2^k + ... + n^k) mod 1e9+7.
// S(x) = 1^k + ... + x^k is a polynomial of degree d = k + 1 in x. Compute y[i] = S(i) for i = 0..d
// (y indexed by the point, y[0] = 0: the empty sum, not 0^0), then evaluate at x = n with
// lagrange_consecutive from templates/math/lagrange-interpolation.cpp. O(k log MOD) time, O(k) memory.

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
    long long n;
    int k;
    cin >> n >> k;
    int d = k + 1;
    vector<long long> y(d + 1);
    y[0] = 0;  // S(0) is the empty sum, even for k = 0
    for (int i = 1; i <= d; ++i) y[i] = (y[i - 1] + power(i, k)) % MOD;
    cout << lagrange_consecutive(y, n) << '\n';
}
