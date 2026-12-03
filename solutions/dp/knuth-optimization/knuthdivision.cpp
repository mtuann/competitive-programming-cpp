// Problem: Knuth Division
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/2088/
// Topic: interval DP, Knuth optimization, prefix sums
// Idea: dp[l][r] = min over l <= k < r of dp[l][k] + dp[k+1][r] + sum(l, r) (the first cut of [l, r] at k costs
//   the sum). sum(l, r) satisfies the quadrangle inequality (with equality) and grows with the interval, so the
//   largest best split is monotone: search k only in [opt[l][r-1], opt[l+1][r]]. O(n^2) time.
// Convention: a[1..n], S[0] = 0, sum(l, r) = S[r] - S[l-1], closed intervals [l, r].
// Memory: two 5001 x 5001 tables (8-byte dp + 4-byte opt) = about 300 MB < 512 MB.

#include <algorithm>
#include <climits>
#include <iostream>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<long long> S(n + 1, 0);
    for (int i = 1; i <= n; ++i) {
        long long x;
        cin >> x;
        S[i] = S[i - 1] + x;
    }
    vector<vector<long long>> dp(n + 1, vector<long long>(n + 1, 0));
    vector<vector<int>> opt(n + 1, vector<int>(n + 1, 0));
    for (int i = 1; i <= n; ++i) opt[i][i] = i;
    for (int len = 2; len <= n; ++len) {
        for (int l = 1; l + len - 1 <= n; ++l) {
            int r = l + len - 1;
            int lo = opt[l][r - 1], hi = min(opt[l + 1][r], r - 1);
            long long w = S[r] - S[l - 1];
            dp[l][r] = LLONG_MAX;
            for (int k = lo; k <= hi; ++k) {
                long long cand = dp[l][k] + dp[k + 1][r] + w;
                if (cand <= dp[l][r]) dp[l][r] = cand, opt[l][r] = k;
            }
        }
    }
    cout << dp[1][n] << '\n';
    return 0;
}
