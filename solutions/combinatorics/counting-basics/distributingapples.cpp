// Problem: Distributing Apples
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1716
// Topic: stars and bars, binomial coefficient, factorial tables modulo a prime
// Idea: the number of nonnegative solutions of x1 + ... + xn = m is C(n + m - 1, n - 1):
//       m stars and n - 1 bars in a row of n + m - 1 symbols. The table must reach n + m - 1 (up to 2e6 - 1).
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/combinatorics/counting-basics/distributingapples/

#include <iostream>
#include <vector>

using namespace std;

static constexpr long long MOD = 1'000'000'007;

long long mod_pow(long long a, long long e, long long mod) {
    long long result = 1 % mod;
    a %= mod;
    while (e > 0) {
        if (e & 1LL) result = result * a % mod;
        a = a * a % mod;
        e >>= 1LL;
    }
    return result;
}

struct Comb {   // templates/math/factorial-binomial-mod.cpp
    int max_n;
    long long mod;
    vector<long long> fact, inv_fact;

    Comb(int max_n, long long mod) : max_n(max_n), mod(mod), fact(max_n + 1), inv_fact(max_n + 1) {
        fact[0] = 1;
        for (int i = 1; i <= max_n; ++i) fact[i] = fact[i - 1] * i % mod;
        inv_fact[max_n] = mod_pow(fact[max_n], mod - 2, mod);
        for (int i = max_n; i > 0; --i) inv_fact[i - 1] = inv_fact[i] * i % mod;
    }

    long long binom(int n, int k) const {
        if (n < 0 || n > max_n || k < 0 || k > n) return 0;
        return fact[n] * inv_fact[k] % mod * inv_fact[n - k] % mod;
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, m;
    cin >> n >> m;

    Comb comb(n + m - 1, MOD);                      // the largest top index is n + m - 1
    cout << comb.binom(n + m - 1, n - 1) << '\n';   // choose the n - 1 bar positions
    return 0;
}
