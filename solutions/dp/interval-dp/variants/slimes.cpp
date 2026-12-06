// Problem: Slimes (Educational DP Contest N), second route: Knuth optimization
// Judge: AtCoder
// Source URL: https://atcoder.jp/contests/dp/tasks/dp_n
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/dp/interval-dp/slimes/
// Same recurrence dp[l][r] = min_{l <= k < r} dp[l][k] + dp[k+1][r] + sum(l, r), but the cost sum(l, r)
// satisfies the quadrangle inequality (with equality) and is monotone on nested intervals, so the leftmost
// best split opt[l][r] lies between opt[l][r-1] and opt[l+1][r]. Scanning only that window makes the
// total work over one length telescope to O(n): O(n^2) time, O(n^2) memory.
// Convention: a[1..n], S[0] = 0, opt[i][i] = i.

#include <climits>
#include <iostream>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    if (!(cin >> n)) return 0;
    vector<long long> S(n + 1, 0);
    for (int i = 1; i <= n; ++i) {
        long long a;
        cin >> a;
        S[i] = S[i - 1] + a;
    }

    vector<vector<long long>> dp(n + 2, vector<long long>(n + 2, 0));
    vector<vector<int>> opt(n + 2, vector<int>(n + 2, 0));
    for (int i = 1; i <= n; ++i) opt[i][i] = i;
    for (int len = 2; len <= n; ++len) {
        for (int l = 1; l + len - 1 <= n; ++l) {
            int r = l + len - 1;
            dp[l][r] = LLONG_MAX;
            int lo = opt[l][r - 1], hi = min(opt[l + 1][r], r - 1);
            for (int k = lo; k <= hi; ++k) {
                long long cand = dp[l][k] + dp[k + 1][r];
                if (cand < dp[l][r]) dp[l][r] = cand, opt[l][r] = k;
            }
            dp[l][r] += S[r] - S[l - 1];
        }
    }
    cout << dp[1][n] << '\n';
    return 0;
}
