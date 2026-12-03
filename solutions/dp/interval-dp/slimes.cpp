// Problem: Slimes (Educational DP Contest N)
// Judge: AtCoder
// Source URL: https://atcoder.jp/contests/dp/tasks/dp_n
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/dp/interval-dp/slimes/
// Convention: a[1..n] (a[0] unused), S[0] = 0, dp[l][r] for 1 <= l <= r <= n, as templates/dp/interval-dp.cpp.

#include <climits>
#include <iostream>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    if (!(cin >> n)) return 0;
    vector<long long> a(n + 1), S(n + 1, 0);
    for (int i = 1; i <= n; ++i) {
        cin >> a[i];
        S[i] = S[i - 1] + a[i];
    }

    // dp[l][r] = minimum cost to merge slimes l..r into one; dp[i][i] = 0.
    vector<vector<long long>> dp(n + 1, vector<long long>(n + 1, 0));
    for (int len = 2; len <= n; ++len) {
        for (int l = 1; l + len - 1 <= n; ++l) {
            int r = l + len - 1;
            dp[l][r] = LLONG_MAX;
            for (int k = l; k < r; ++k)
                dp[l][r] = min(dp[l][r], dp[l][k] + dp[k + 1][r] + (S[r] - S[l - 1]));
        }
    }
    cout << dp[1][n] << '\n';
    return 0;
}
