// Brute force for AtCoder ABC218 H - Red and Blue Lamps: DP over the original coloring, no reduction and no
// penalty. dp[j][c] = best reward of the first lamps with j red lamps, the last lamp of color c (1 = red).
// O(N * R); fine for N <= 3000.
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, r;
    cin >> n >> r;
    vector<long long> a(n, 0);
    for (int i = 1; i <= n - 1; ++i) cin >> a[i];  // a[i] between lamps i and i + 1
    const long long NEG = -(1LL << 62);
    vector<vector<long long>> dp(r + 1, vector<long long>(2, NEG));
    dp[0][0] = 0;
    if (r >= 1) dp[1][1] = 0;
    for (int i = 2; i <= n; ++i) {
        vector<vector<long long>> nd(r + 1, vector<long long>(2, NEG));
        for (int j = 0; j <= r; ++j)
            for (int c = 0; c < 2; ++c) {
                if (dp[j][c] == NEG) continue;
                for (int d = 0; d < 2; ++d) {
                    int nj = j + d;
                    if (nj > r) continue;
                    nd[nj][d] = max(nd[nj][d], dp[j][c] + (c != d ? a[i - 1] : 0));
                }
            }
        dp = nd;
    }
    cout << max(dp[r][0], dp[r][1]) << '\n';
    return 0;
}
