// Template: the first DP, two ways - fewest coins with total exactly x (each coin value unlimited).
// Signal: brute-force recursion calls the same subproblem many times; the answer for x depends only on smaller totals x - c.
// Assumes: coin values >= 1, stored 0-based in a vector; memo / dp are indexed by the total x itself, 0..X inclusive (X + 1 cells).
// State: best(x) = fewest coins whose values add up to exactly x (INF if impossible).
// Recurrence: best(0) = 0; best(x) = 1 + min over coins c <= x of best(x - c) (the last coin is c).
// Exposes: best (top-down, memoized recursion) and min_coins_table (bottom-up, increasing x).
// Complexity: O(X * n) time, O(X) memory (X = target total, n = number of coin values).
// Main trap: top-down recursion depth reaches X (stack overflow for X = 10^6); use the table there.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/dp/foundations/

#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

const int INF = 1000000000;

// Top-down: memo[x] = -1 means "not computed yet".
vector<int> coins, memo;

int best(int x) {
    if (x == 0) return 0;                       // base case: no coins needed
    if (memo[x] != -1) return memo[x];          // computed before: reuse it
    int res = INF;
    for (int c : coins)
        if (c <= x) res = min(res, best(x - c) + 1);   // the last coin is c
    return memo[x] = res;
}

// Bottom-up: dp[x] for x = 0, 1, ..., X; every dp[x - c] is final before dp[x] reads it.
vector<int> min_coins_table(const vector<int> &cs, int X) {
    vector<int> dp(X + 1, INF);
    dp[0] = 0;
    for (int x = 1; x <= X; ++x)
        for (int c : cs)
            if (c <= x && dp[x - c] != INF) dp[x] = min(dp[x], dp[x - c] + 1);
    return dp;
}

int main() {
    coins = {1, 3, 4};
    int X = 6;
    memo.assign(X + 1, -1);
    cout << best(X) << ' ' << min_coins_table(coins, X)[X] << '\n';   // 2 2 (6 = 3 + 3)
    return 0;
}
