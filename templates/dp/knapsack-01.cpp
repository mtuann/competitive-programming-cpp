// Template: knapsack, the 2D table and the two 1D loops (max value, total weight at most W).
// Signal: items with a weight and a value, one capacity W; each item at most once (0/1) or any number
//   of times (unbounded).
// State: dp[i][j] = best value using only the first i items with total weight at most j.
// Recurrence (0/1): dp[i][j] = max(dp[i-1][j], dp[i-1][j - w] + v) (skip item i, or take it once).
// Exposes: knapsack_table (full table + reconstruct, for printing the chosen items),
//   knapsack_01 (1D, capacity loop DOWNWARD: each item at most once),
//   knapsack_unbounded (1D, capacity loop UPWARD: each item any number of times).
// Assumes: weights >= 1, W + 1 values fit in memory; items 1..n: w[1..n], v[1..n] (size n + 1, index 0 unused); capacities 0..W.
// Complexity: O(n * W) time; O(W) memory for the 1D loops, O((n + 1) * (W + 1)) for the table.
// Main trap: the loop direction IS the item rule; an upward loop in 0/1 takes the same item again.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/dp/knapsack-family/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/dp/knapsack-family/bookshop/

#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

using ll = long long;

// Full 0/1 table: dp[i][j] for i = 0..n items and capacities j = 0..W.
vector<vector<ll>> knapsack_table(const vector<int> &w, const vector<ll> &v, int W) {
    int n = (int)w.size() - 1;
    vector<vector<ll>> dp(n + 1, vector<ll>(W + 1, 0));  // dp[0][j] = 0: no items
    for (int i = 1; i <= n; ++i)
        for (int j = 0; j <= W; ++j) {
            dp[i][j] = dp[i - 1][j];  // skip item i
            if (w[i] <= j) dp[i][j] = max(dp[i][j], dp[i - 1][j - w[i]] + v[i]);  // take it
        }
    return dp;
}

// Walk back from dp[n][W]: item i was taken iff the value changed. Returns item numbers 1..n.
vector<int> reconstruct(const vector<vector<ll>> &dp, const vector<int> &w, int W) {
    vector<int> taken;
    for (int i = (int)w.size() - 1, j = W; i >= 1; --i)
        if (dp[i][j] != dp[i - 1][j]) {
            taken.push_back(i);
            j -= w[i];
        }
    reverse(taken.begin(), taken.end());
    return taken;
}

// 0/1, one row: dp[j] = best value with total weight at most j, each item at most once.
vector<ll> knapsack_01(const vector<int> &w, const vector<ll> &v, int W) {
    vector<ll> dp(W + 1, 0);
    for (int i = 1; i < (int)w.size(); ++i)
        for (int j = W; j >= w[i]; --j)  // downward: dp[j - w[i]] does not contain item i yet
            dp[j] = max(dp[j], dp[j - w[i]] + v[i]);
    return dp;
}

// Unbounded, one row: the same update, each item any number of times.
vector<ll> knapsack_unbounded(const vector<int> &w, const vector<ll> &v, int W) {
    vector<ll> dp(W + 1, 0);
    for (int i = 1; i < (int)w.size(); ++i)
        for (int j = w[i]; j <= W; ++j)  // upward: dp[j - w[i]] may already contain item i
            dp[j] = max(dp[j], dp[j - w[i]] + v[i]);
    return dp;
}

int main() {
    vector<int> w = {0, 3, 4, 2};  // items 1..3; index 0 unused
    vector<ll> v = {0, 4, 5, 3};
    int W = 6;
    cout << knapsack_01(w, v, W)[W] << ' ' << knapsack_unbounded(w, v, W)[W] << '\n';  // 8 9
    for (int i : reconstruct(knapsack_table(w, v, W), w, W)) cout << i << ' ';          // items 2 3
    cout << '\n';
    return 0;
}
