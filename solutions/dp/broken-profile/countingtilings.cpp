// Problem: Counting Tilings
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/2181
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/dp/broken-profile/countingtilings/
// Broken profile DP cell by cell: rows 0..n-1, columns 0..m-1, bit r = row r of the profile.
// Before cell (i, j): bit r < i is cell (r, j+1), bit r >= i is cell (r, j); 1 = already covered.
// O(n * m * 2^n) with n = min(n, m) <= 10: about 1e7 transitions.

#include <algorithm>
#include <iostream>
#include <utility>
#include <vector>

using namespace std;

constexpr int MOD = 1'000'000'007;

int main() {
    int n, m;
    cin >> n >> m;
    if (n > m) swap(n, m);  // CSES already has n <= 10; this also handles any other input
    const int full = 1 << n;
    vector<int> dp(full, 0), nxt(full);
    dp[0] = 1;
    for (int j = 0; j < m; ++j)
        for (int i = 0; i < n; ++i) {
            fill(nxt.begin(), nxt.end(), 0);
            for (int mask = 0; mask < full; ++mask) {
                int ways = dp[mask];
                if (ways == 0) continue;
                if (mask >> i & 1) {  // already covered (from the left, or from above)
                    int to = mask ^ (1 << i);
                    nxt[to] = (nxt[to] + ways) % MOD;
                } else {
                    int to = mask | (1 << i);  // horizontal: (i, j) + (i, j+1)
                    nxt[to] = (nxt[to] + ways) % MOD;
                    if (i + 1 < n && !(mask >> (i + 1) & 1)) {  // vertical: (i, j) + (i+1, j)
                        to = mask | (1 << (i + 1));
                        nxt[to] = (nxt[to] + ways) % MOD;
                    }
                }
            }
            swap(dp, nxt);
        }
    cout << dp[0] << '\n';  // nothing sticks out of the right edge
    return 0;
}
