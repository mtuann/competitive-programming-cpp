// Problem: Bracket Sequences II
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/2187
// Topic: reflection principle (ballot paths), factorial tables modulo a prime
// Idea: scan the prefix; if its balance ever drops below 0 the answer is 0. Otherwise the rest is a path of
//       L = n - k steps from height b (the prefix balance) to 0 that never goes below 0:
//       C(L, (L - b) / 2) - C(L, (L + b + 2) / 2) by reflecting across -1 (0 when L + b is odd).
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/combinatorics/special-counting-sequences/bracketsequences2/

#include <iostream>
#include <string>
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

long long paths_nonneg(const Comb& c, int len, int a, int b) {
    if (a < 0 || b < 0 || len < 0 || (len + a + b) % 2 != 0) return 0;
    long long all = c.binom(len, (len + b - a) / 2);
    long long bad = c.binom(len, (len + b + a + 2) / 2);
    return (all - bad + c.mod) % c.mod;
}

int main() {
    int n;
    string s;
    cin >> n >> s;
    int balance = 0;
    for (char ch : s) {
        balance += ch == '(' ? 1 : -1;
        if (balance < 0) {            // the prefix itself is already invalid
            cout << 0 << '\n';
            return 0;
        }
    }
    int rest = n - (int)s.size();
    Comb c(rest, MOD);
    cout << paths_nonneg(c, rest, balance, 0) << '\n';
    return 0;
}
