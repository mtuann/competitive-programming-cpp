// Brute force for VNOJ MTREECOL (Color a Tree): a bitmask DP over the set of already coloured
// nodes. dp[mask] = minimum cost of colouring exactly the nodes of mask first (mask closed under
// parents); the next node v needs its parent in mask and finishes at time |mask| + 1.
// O(2^n * n) per test: only for n <= 15.
#include <climits>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, root;
    while (cin >> n >> root && (n || root)) {
        vector<long long> c(n);
        for (auto &x : c) cin >> x;
        vector<int> par(n, -1);
        for (int i = 0; i < n - 1; ++i) {
            int u, v;
            cin >> u >> v;
            par[v - 1] = u - 1;
        }
        vector<long long> dp(1 << n, LLONG_MAX);
        dp[0] = 0;
        for (int mask = 0; mask < (1 << n); ++mask) {
            if (dp[mask] == LLONG_MAX) continue;
            int t = __builtin_popcount(mask) + 1;
            for (int v = 0; v < n; ++v) {
                if (mask >> v & 1) continue;
                bool ok = (v == root - 1) || (par[v] >= 0 && (mask >> par[v] & 1));
                if (!ok) continue;
                long long cost = dp[mask] + c[v] * t;
                if (cost < dp[mask | 1 << v]) dp[mask | 1 << v] = cost;
            }
        }
        cout << dp[(1 << n) - 1] << '\n';
    }
    return 0;
}
