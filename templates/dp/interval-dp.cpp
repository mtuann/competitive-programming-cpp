// Template: interval DP, split-point form (merge adjacent piles; merging costs the sum of the merged interval).
// Signal: the answer on a contiguous interval [l, r] is the best, over a first split l <= k < r, of the two
//   smaller intervals [l, k] and [k + 1, r] plus a cost that depends only on (l, k, r).
// State: dp[l][r] = minimum total cost to merge a[l..r] into one pile; dp[i][i] = 0.
// Recurrence: dp[l][r] = min over l <= k < r of dp[l][k] + dp[k + 1][r] + sum(l, r).
// Assumes: a[1..n] (size n + 1, a[0] unused); S[0] = 0, sum(l, r) = S[r] - S[l - 1]; intervals [l, r] are closed, 1 <= l <= r <= n.
// Exposes: merge_cost(a) -> { dp, opt } (opt[l][r] = the first split k that reaches the minimum, smallest k on ties);
//   parenthesize(a, opt, l, r) -> the optimal merge order as text, e.g. "((3 3) (2 4))".
// Complexity: O(n^3) time ((n^3 - n) / 6 split candidates), O(n^2) memory (two (n + 1) x (n + 1) tables).
// Main trap: filling dp[l][r] before the smaller intervals it reads: loop by length (or l from n down to 1).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/dp/interval-dp/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/dp/interval-dp/slimes/

#include <climits>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

struct IntervalDp {
    vector<vector<long long>> dp;  // dp[l][r], 1 <= l <= r <= n
    vector<vector<int>> opt;       // opt[l][r] = best first split k
};

IntervalDp merge_cost(const vector<long long> &a) {
    int n = static_cast<int>(a.size()) - 1;
    vector<long long> S(n + 1, 0);
    for (int i = 1; i <= n; ++i) S[i] = S[i - 1] + a[i];
    vector<vector<long long>> dp(n + 1, vector<long long>(n + 1, 0));  // dp[i][i] = 0
    vector<vector<int>> opt(n + 1, vector<int>(n + 1, 0));
    for (int len = 2; len <= n; ++len) {
        for (int l = 1; l + len - 1 <= n; ++l) {
            int r = l + len - 1;
            dp[l][r] = LLONG_MAX;
            for (int k = l; k < r; ++k) {
                long long cand = dp[l][k] + dp[k + 1][r] + (S[r] - S[l - 1]);
                if (cand < dp[l][r]) {
                    dp[l][r] = cand;
                    opt[l][r] = k;
                }
            }
        }
    }
    return {dp, opt};
}

string parenthesize(const vector<long long> &a, const vector<vector<int>> &opt, int l, int r) {
    if (l == r) return to_string(a[l]);
    int k = opt[l][r];
    return "(" + parenthesize(a, opt, l, k) + " " + parenthesize(a, opt, k + 1, r) + ")";
}

int main() {
    vector<long long> a = {0, 3, 3, 2, 4};  // a[1..4]
    int n = static_cast<int>(a.size()) - 1;
    IntervalDp res = merge_cost(a);
    cout << res.dp[1][n] << ' ' << parenthesize(a, res.opt, 1, n) << '\n';  // 24 ((3 3) (2 4))
    return 0;
}
