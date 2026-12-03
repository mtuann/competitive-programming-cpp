// Template: Catalan numbers, reflection (ballot) path counts and the depth-bounded bracket table
// Signal: balanced bracket sequences, Dyck paths, "never below zero", binary trees / triangulations of
//         size m; a given prefix to complete; a maximum nesting depth.
// Assumes: mod is prime and max_n < mod (factorial tables, indexed by the value itself, fact[0..max_n]);
//          a path is a word of +1 / -1 steps, heights are counted from 0 (the empty prefix has height 0).
//          catalan(m) needs 2m <= max_n; paths_nonneg(len, a, b) needs len <= max_n.
//          ballot_table works for any modulus: dp[i][h], 0 <= i <= n, 0 <= h <= max_h (+ one zero column).
// Exposes: Comb(max_n, mod) with binom; catalan(c, m) = C(2m, m) - C(2m, m + 1);
//          paths_nonneg(c, len, a, b) = paths of len steps from height a to height b that never go below 0;
//          ballot_table(n, max_h, mod).
// Complexity: Comb build O(max_n + log mod) time, 16 (max_n + 1) bytes; catalan / paths_nonneg O(1);
//             ballot_table O(n * max_h) time and 8 (n + 1)(max_h + 2) bytes.
// Main trap: odd length (the answer is 0), and reflecting across height 0 instead of -1.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/combinatorics/special-counting-sequences/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/combinatorics/special-counting-sequences/bracketsequences1/

#include <iostream>
#include <vector>

using namespace std;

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

// Paths of len steps (+1 or -1) from height a >= 0 to height b >= 0 that never go below 0.
// All paths: C(len, ups) with ups = (len + b - a) / 2. Bad paths touch -1; flipping every step after the
// first touch maps them one-to-one onto all paths from a to -2 - b: C(len, (len + b + a + 2) / 2) (symmetry).
long long paths_nonneg(const Comb& c, int len, int a, int b) {
    if (a < 0 || b < 0 || len < 0 || (len + a + b) % 2 != 0) return 0;
    long long all = c.binom(len, (len + b - a) / 2);
    long long bad = c.binom(len, (len + b + a + 2) / 2);
    return (all - bad + c.mod) % c.mod;
}

// The m-th Catalan number: balanced sequences of m pairs = paths of 2m steps from 0 to 0.
long long catalan(const Comb& c, int m) {
    return (c.binom(2 * m, m) - c.binom(2 * m, m + 1) + c.mod) % c.mod;
}

// dp[i][h] = prefixes of length i with balance h that never go below 0 nor above max_h.
// dp[n][0] counts the balanced sequences of length n with depth <= max_h (max_h >= n / 2: Catalan).
vector<vector<long long>> ballot_table(int n, int max_h, long long mod) {
    vector<vector<long long>> dp(n + 1, vector<long long>(max_h + 2, 0));
    dp[0][0] = 1 % mod;
    for (int i = 1; i <= n; ++i)
        for (int h = 0; h <= max_h; ++h) {
            long long open = h > 0 ? dp[i - 1][h - 1] : 0;   // the last bracket is '('
            long long close = dp[i - 1][h + 1];               // the last bracket is ')'
            dp[i][h] = (open + close) % mod;
        }
    return dp;
}

int main() {
    const long long MOD = 1000000007LL;
    Comb c(20, MOD);
    cout << catalan(c, 3) << ' ' << paths_nonneg(c, 3, 1, 0) << ' ' << ballot_table(6, 3, MOD)[6][0] << '\n';   // 5 2 5
    return 0;
}
