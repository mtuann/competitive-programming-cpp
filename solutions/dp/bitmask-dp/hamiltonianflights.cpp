// Problem: Hamiltonian Flights
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1690
// Topic: bitmask DP, dp[mask][last], Held-Karp
// Idea: dp[mask][v] = routes from city 1 that visit exactly the cities of mask and end at v
// (bit i = city i + 1). Only masks that contain city 1 can be reached, and a mask that already
// contains city n is extended only when it is full, so the answer is dp[full][n - 1].

#include <iostream>
#include <utility>
#include <vector>

using namespace std;

const int MOD = 1'000'000'007;
static int dp[1 << 20][20];  // 2^20 * 20 ints = 83,886,080 bytes

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, m;
    cin >> n >> m;
    vector<vector<int>> cnt(n, vector<int>(n, 0));
    for (int i = 0; i < m; ++i) {
        int a, b;
        cin >> a >> b;
        --a, --b;  // cities 1..n become bits 0..n-1
        cnt[a][b]++;
    }
    vector<vector<pair<int, int>>> out(n);  // (next city, number of flights)
    for (int v = 0; v < n; ++v)
        for (int u = 0; u < n; ++u)
            if (cnt[v][u]) out[v].push_back({u, cnt[v][u]});

    int full = (1 << n) - 1;
    dp[1][0] = 1;  // only city 1 visited, standing on it
    for (int mask = 1; mask <= full; mask += 2) {  // odd masks: city 1 is always in
        if ((mask >> (n - 1) & 1) && mask != full) continue;  // city n must come last
        for (int v = 0; v < n; ++v) {
            int ways = dp[mask][v];
            if (ways == 0) continue;
            for (auto [u, c] : out[v]) {
                if (mask >> u & 1) continue;
                int &to = dp[mask | 1 << u][u];
                to = (to + (long long)ways * c) % MOD;
            }
        }
    }
    cout << dp[full][n - 1] << '\n';
    return 0;
}
