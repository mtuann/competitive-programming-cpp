// Template: Lagrange interpolation (evaluate a polynomial at x from its values at 0, 1, ..., d)
// Signal: the answer is a polynomial of known degree d in a huge parameter x (a sum of k-th powers,
//   a DP whose value is polynomial in n), d up to a few million, and only f(0..d) can be computed directly.
// Assumes: y[0..d] are the values f(0), f(1), ..., f(d) modulo MOD, indexed by the point itself
//   (y[i] = f(i), consecutive points 0..d); f has degree <= d; MOD is prime and MOD > d, so i! is
//   invertible for i <= d; x is any value 0 <= x < 2^63 and is reduced modulo MOD first.
// Exposes: lagrange_consecutive(y, x) (O(d) per call), lagrange_general(xs, ys, x) (any distinct
//   points, O(d^2)), power(b, e).
// Complexity: lagrange_consecutive O(d + log MOD) time, O(d) extra memory (pre, suf, ifact: 3 arrays
//   of about d cells); lagrange_general O(d^2 + d log MOD) time, O(1) extra memory.
// Main trap: dividing the full product (x - 0)...(x - d) by (x - i) fails when x is one of the points
//   (x - i = 0 modulo MOD); prefix and suffix products skip that factor without dividing. The sign of
//   term i is (-1)^(d - i).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/lagrange-interpolation/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/lagrange-interpolation/thesumofthekthpowers/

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

// f(x) mod MOD from f(xs[i]) = ys[i] at distinct points xs[i] (any order, values in [0, MOD)).
long long lagrange_general(const vector<long long>& xs, const vector<long long>& ys, long long x) {
    int n = (int)xs.size();
    x %= MOD;
    long long res = 0;
    for (int i = 0; i < n; ++i) {
        long long num = 1, den = 1;
        for (int j = 0; j < n; ++j) {
            if (j == i) continue;
            num = num * ((x - xs[j]) % MOD + MOD) % MOD;
            den = den * ((xs[i] - xs[j]) % MOD + MOD) % MOD;
        }
        res = (res + ys[i] % MOD * num % MOD * power(den, MOD - 2)) % MOD;
    }
    return res;
}

int main() {
    // f(i) = 0^2 + 1^2 + ... + i^2 at i = 0..3; f(6) = 91.
    vector<long long> y = {0, 1, 5, 14};
    cout << lagrange_consecutive(y, 6) << '\n';                        // 91
    cout << lagrange_general({0, 1, 2, 3}, {0, 1, 5, 14}, 6) << '\n';  // 91
    return 0;
}
