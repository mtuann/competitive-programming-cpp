// Template: Knuth optimization (the Knuth-Yao speedup) for split-point interval DP.
// Signal: dp[l][r] = min over l <= k < r of dp[l][k] + dp[k + 1][r] + cost(l, r), with n up to a few thousand
//   (the plain O(n^3) interval DP is too slow).
// Conditions on cost, for all a <= b <= c <= d:
//   quadrangle inequality  cost(a, c) + cost(b, d) <= cost(a, d) + cost(b, c)
//   monotone on nesting    cost(b, c) <= cost(a, d)
//   Then opt[l][r - 1] <= opt[l][r] <= opt[l + 1][r], where opt[l][r] = the LARGEST best split.
// State: dp[l][r] = the minimum for the closed interval [l, r]; dp[i][i] = 0, opt[i][i] = i.
// Assumes: 1-based closed intervals [l, r], 1 <= l <= r <= n; cost(l, r) is O(1) (prefix sums) and does not depend on k.
// Exposes: knuth_interval_dp(n, cost) -> { dp, opt }, two (n + 1) x (n + 1) tables.
// Complexity: O(n^2) time (the windows of one length telescope to at most 2n candidates), O(n^2) memory.
// Main trap: running it on a cost that breaks a condition returns a wrong minimum silently: test against the full scan.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/dp/knuth-optimization/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/dp/knuth-optimization/knuthdivision/

#include <algorithm>
#include <climits>
#include <iostream>
#include <vector>

using namespace std;

struct KnuthDp {
    vector<vector<long long>> dp;  // dp[l][r], 1 <= l <= r <= n
    vector<vector<int>> opt;       // opt[l][r] = largest split k reaching dp[l][r]
};

template <class Cost>
KnuthDp knuth_interval_dp(int n, const Cost &cost) {
    vector<vector<long long>> dp(n + 1, vector<long long>(n + 1, 0));  // dp[i][i] = 0
    vector<vector<int>> opt(n + 1, vector<int>(n + 1, 0));
    for (int i = 1; i <= n; ++i) opt[i][i] = i;
    for (int len = 2; len <= n; ++len) {
        for (int l = 1; l + len - 1 <= n; ++l) {
            int r = l + len - 1;
            int lo = opt[l][r - 1], hi = min(opt[l + 1][r], r - 1);  // the window
            long long w = cost(l, r);
            dp[l][r] = LLONG_MAX;
            for (int k = lo; k <= hi; ++k) {
                long long cand = dp[l][k] + dp[k + 1][r] + w;
                if (cand <= dp[l][r]) {  // <=: keep the largest best k
                    dp[l][r] = cand;
                    opt[l][r] = k;
                }
            }
        }
    }
    return {dp, opt};
}

int main() {
    vector<long long> a = {0, 2, 7, 3, 2, 5};  // a[1..5], CSES Knuth Division sample
    int n = static_cast<int>(a.size()) - 1;
    vector<long long> S(n + 1, 0);
    for (int i = 1; i <= n; ++i) S[i] = S[i - 1] + a[i];
    auto sum = [&](int l, int r) { return S[r] - S[l - 1]; };
    KnuthDp res = knuth_interval_dp(n, sum);
    cout << res.dp[1][n] << ' ' << res.opt[1][n] << '\n';  // 43 2
    return 0;
}
