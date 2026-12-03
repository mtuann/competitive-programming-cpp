// Template: broken profile DP, cell by cell (count domino tilings of an n x m grid).
// Signal: a grid with one short side (about <= 12); pieces only touch neighbouring cells; count or optimise fillings.
// Assumes: rows 0..n-1, columns 0..m-1 (0-based); cells are processed column by column, top to bottom;
//          bit r of the profile belongs to row r (bit 0 = row 0, the least significant bit).
//          Before cell (i, j): bit r < i describes cell (r, j+1), bit r >= i describes cell (r, j); 1 = already covered.
// Exposes: count_domino_tilings(n, m): number of tilings with 1x2 / 2x1 dominoes modulo 1e9+7.
// Complexity: O(n * m * 2^min(n, m)) time, O(2^min(n, m)) memory (the profile runs over the shorter side).
// Main trap: the answer is dp[0] after the last cell: nothing may stick out of the right edge.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/dp/broken-profile/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/dp/broken-profile/countingtilings/

#include <algorithm>
#include <iostream>
#include <utility>
#include <vector>

using namespace std;

constexpr int MOD = 1'000'000'007;

int count_domino_tilings(int n, int m) {
    if (n > m) swap(n, m);  // the profile runs over the shorter side
    const int full = 1 << n;
    vector<int> dp(full, 0), nxt(full);
    dp[0] = 1;  // before cell (0, 0) nothing is covered
    for (int j = 0; j < m; ++j)
        for (int i = 0; i < n; ++i) {
            fill(nxt.begin(), nxt.end(), 0);
            for (int mask = 0; mask < full; ++mask) {
                int ways = dp[mask];
                if (ways == 0) continue;
                if (mask >> i & 1) {  // (i, j) is already covered: (i, j+1) stays free
                    int to = mask ^ (1 << i);
                    nxt[to] = (nxt[to] + ways) % MOD;
                } else {
                    int to = mask | (1 << i);  // horizontal domino: covers (i, j) and (i, j+1)
                    nxt[to] = (nxt[to] + ways) % MOD;
                    if (i + 1 < n && !(mask >> (i + 1) & 1)) {  // vertical domino: covers (i, j) and (i+1, j)
                        to = mask | (1 << (i + 1));
                        nxt[to] = (nxt[to] + ways) % MOD;
                    }
                }
            }
            swap(dp, nxt);
        }
    return dp[0];  // after the last cell the profile is column m, which does not exist: it must be empty
}

int main() {
    cout << count_domino_tilings(4, 7) << '\n';  // 781
    return 0;
}
