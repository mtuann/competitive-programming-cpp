// Problem: 1155 - Number of Dice Rolls With Target Sum
// Judge: LeetCode (function signature numRollsToTarget(n, k, target); this file reads "n k target" from stdin)
// Source URL: https://leetcode.com/problems/number-of-dice-rolls-with-target-sum/
// Topic: bounded compositions (uniform bounds 1 <= x_i <= k)
// Idea: shift y_i = x_i - 1 in [0, k - 1], so y_0 + ... + y_{n-1} = target - n; stars and bars counts every
//       nonnegative solution, inclusion-exclusion over the t dice forced to y_i >= k removes the overshoots:
//       sum over t of (-1)^t C(n, t) C(target - n - t k + n - 1, n - 1), modulo 1e9+7.
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/combinatorics/bounded-compositions/numberofdicerolls/

#include <iostream>
#include <vector>

using namespace std;

static constexpr long long MOD = 1'000'000'007;

long long mod_pow(long long base, long long exp) {
    long long result = 1;
    base %= MOD;
    while (exp > 0) {
        if (exp & 1) result = result * base % MOD;
        base = base * base % MOD;
        exp >>= 1;
    }
    return result;
}

int main() {
    long long n, k, target;
    cin >> n >> k >> target;
    int max_n = (int)(target + n);                     // tops of the binomials stay below target + n
    vector<long long> fact(max_n + 1), inv_fact(max_n + 1);
    fact[0] = 1;
    for (int i = 1; i <= max_n; ++i) fact[i] = fact[i - 1] * i % MOD;
    inv_fact[max_n] = mod_pow(fact[max_n], MOD - 2);
    for (int i = max_n; i > 0; --i) inv_fact[i - 1] = inv_fact[i] * i % MOD;
    auto C = [&](long long a, long long b) -> long long {
        if (b < 0 || a < 0 || b > a) return 0;
        return fact[a] * inv_fact[b] % MOD * inv_fact[a - b] % MOD;
    };

    long long S = target - n;                           // each die shows at least 1
    long long answer = 0;
    for (long long t = 0; t <= n && t * k <= S; ++t) {  // t dice forced to show more than k
        long long term = C(n, t) * C(S - t * k + n - 1, n - 1) % MOD;
        answer = (t % 2 == 0) ? (answer + term) % MOD : (answer - term + MOD) % MOD;
    }
    cout << answer << '\n';                             // S < 0 skips the loop: answer 0
    return 0;
}
