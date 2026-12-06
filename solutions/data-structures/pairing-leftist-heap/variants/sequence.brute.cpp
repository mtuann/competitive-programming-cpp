// Brute force for Luogu P4331 Sequence: with u_i = t_i - i, find a non-decreasing w minimizing
// sum |u_i - w_i|. Some optimal w uses only values from {u_j}, so a DP over the sorted distinct values
// (dp[j] = best cost with w_i = value j) in O(n * k) finds the minimum; backtracking gives z_i = w_i + i.
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <vector>
using namespace std;

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<long long> u(n + 1);
    for (int i = 1; i <= n; ++i) scanf("%lld", &u[i]), u[i] -= i;
    vector<long long> c(u.begin() + 1, u.end());
    sort(c.begin(), c.end());
    c.erase(unique(c.begin(), c.end()), c.end());
    int k = c.size();
    const long long INF = (long long)4e18;
    vector<vector<long long>> dp(n + 1, vector<long long>(k, 0));
    for (int i = 1; i <= n; ++i) {
        long long best = INF;
        for (int j = 0; j < k; ++j) {
            best = min(best, dp[i - 1][j]);  // previous w <= c[j]
            dp[i][j] = best + llabs(u[i] - c[j]);
        }
    }
    int j = min_element(dp[n].begin(), dp[n].end()) - dp[n].begin();
    long long ans = dp[n][j];
    vector<long long> z(n + 1);
    for (int i = n; i >= 1; --i) {
        z[i] = c[j] + i;
        if (i == 1) break;
        long long need = dp[i][j] - llabs(u[i] - c[j]);
        int jj = 0;
        while (dp[i - 1][jj] != need) ++jj;  // the first j' <= j reaching the prefix minimum
        j = jj;
    }
    printf("%lld\n", ans);
    for (int i = 1; i <= n; ++i) printf("%lld\n", z[i]);
    return 0;
}
