// Problem: Bracket Sequences I
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/2064
// Topic: Catalan numbers, reflection principle, factorial tables modulo a prime
// Idea: a valid sequence of length n = 2m is a path of +1 / -1 steps from 0 to 0 that never goes below 0.
//       All C(2m, m) paths minus the C(2m, m + 1) paths that touch -1 (reflection) = C_m. Odd n: 0.
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/combinatorics/special-counting-sequences/bracketsequences1/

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

struct Comb {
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

long long catalan(const Comb& c, int m) {
    return (c.binom(2 * m, m) - c.binom(2 * m, m + 1) + c.mod) % c.mod;
}

int main() {
    int n;
    cin >> n;
    if (n % 2 == 1) {                 // an odd length can never balance
        cout << 0 << '\n';
        return 0;
    }
    Comb c(n, MOD);                   // the table must reach 2m = n
    cout << catalan(c, n / 2) << '\n';
    return 0;
}
