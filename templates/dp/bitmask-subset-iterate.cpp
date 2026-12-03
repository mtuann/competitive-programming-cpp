// Template: bitmask DP over subsets: dp[mask][last] (Held-Karp), dp[mask] with k = popcount(mask), submasks.
// Signal: n <= about 20 items, cities or jobs; the future depends only on WHICH of them are used
//   (plus, for paths, the one we stand on), not on the order they were used in.
// State: hamiltonian_paths: dp[mask][v] = routes from s that visit exactly the vertices of mask and end at v.
//   min_assignment: dp[mask] = least cost when workers 0..k-1 (k = popcount(mask)) took the jobs of mask.
//   best_partition: f[mask] = best total when the items of mask are split into groups.
// Exposes: hamiltonian_paths (count, mod 1e9+7), min_tour (TSP cycle through 0), min_assignment, best_partition.
// Assumes: items 0..n-1, bit i of mask = item i (0-based; bit 0 is the least significant), n <= 20 so masks
//   fit in int; cnt[u][v] = number of edges u -> v; a judge's 1-based vertex x is item x - 1.
// Complexity: hamiltonian_paths / min_tour O(2^n * n^2) time, O(2^n * n) memory; min_assignment O(2^n * n)
//   time, O(2^n) memory; best_partition O(3^n) time, O(2^n) memory.
// Main trap: a state without `last` cannot check the next edge; and 2^n * n cells must fit in memory.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/dp/bitmask-dp/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/dp/bitmask-dp/hamiltonianflights/

#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

using ll = long long;
const int MOD = 1'000'000'007;
const ll INF = (ll)4e18;

// Routes s -> v that visit every vertex of mask exactly once; the answer for s -> t is dp[(1 << n) - 1][t].
vector<vector<int>> hamiltonian_paths(const vector<vector<int>> &cnt, int s) {
    int n = cnt.size();
    vector<vector<int>> dp(1 << n, vector<int>(n, 0));
    dp[1 << s][s] = 1;  // the route that has only visited s
    for (int mask = 0; mask < (1 << n); ++mask)
        for (int v = 0; v < n; ++v) {
            if (!(mask >> v & 1) || dp[mask][v] == 0) continue;  // v must be in mask, and reached
            for (int u = 0; u < n; ++u) {
                if ((mask >> u & 1) || cnt[v][u] == 0) continue;  // u not visited yet, edge v -> u
                int nmask = mask | 1 << u;
                dp[nmask][u] = (dp[nmask][u] + (ll)dp[mask][v] * cnt[v][u]) % MOD;
            }
        }
    return dp;
}

// Cheapest cycle 0 -> every vertex once -> back to 0 (d[u][v] >= 0, INF = no edge); INF if none.
ll min_tour(const vector<vector<ll>> &d) {
    int n = d.size();
    vector<vector<ll>> dp(1 << n, vector<ll>(n, INF));
    dp[1][0] = 0;
    for (int mask = 1; mask < (1 << n); ++mask)
        for (int v = 0; v < n; ++v) {
            if (!(mask >> v & 1) || dp[mask][v] == INF) continue;
            for (int u = 0; u < n; ++u)
                if (!(mask >> u & 1) && d[v][u] < INF)
                    dp[mask | 1 << u][u] = min(dp[mask | 1 << u][u], dp[mask][v] + d[v][u]);
        }
    ll best = INF;
    for (int v = 1; v < n; ++v)  // close the cycle v -> 0
        if (dp[(1 << n) - 1][v] < INF && d[v][0] < INF) best = min(best, dp[(1 << n) - 1][v] + d[v][0]);
    return n == 1 ? 0 : best;
}

// Worker k takes one job; cost[k][j]. The next worker is k = popcount(mask): no extra dimension needed.
ll min_assignment(const vector<vector<ll>> &cost) {
    int n = cost.size();
    vector<ll> dp(1 << n, INF);
    dp[0] = 0;
    for (int mask = 0; mask < (1 << n); ++mask) {
        if (dp[mask] == INF) continue;
        int k = __builtin_popcount(mask);  // workers 0..k-1 are done
        if (k == n) continue;
        for (int j = 0; j < n; ++j)
            if (!(mask >> j & 1)) dp[mask | 1 << j] = min(dp[mask | 1 << j], dp[mask] + cost[k][j]);
    }
    return dp[(1 << n) - 1];
}

// value[g] = score of putting exactly the items of g in one group; f[mask] = best split of mask.
vector<ll> best_partition(const vector<ll> &value) {
    int full = value.size();  // 2^n
    vector<ll> f(full, -INF);
    f[0] = 0;
    for (int mask = 1; mask < full; ++mask)
        for (int sub = mask; sub > 0; sub = (sub - 1) & mask)  // every nonempty submask, O(3^n) in total
            if ((sub & (mask & -mask)) && f[mask ^ sub] > -INF)  // the group of the lowest item
                f[mask] = max(f[mask], value[sub] + f[mask ^ sub]);
    return f;
}

int main() {
    // Cities 1..4 are items 0..3; edges 1->2 (twice), 1->3, 2->3, 3->2, 2->4, 3->4, 1->4, 4->3.
    vector<vector<int>> cnt(4, vector<int>(4, 0));
    int edges[][2] = {{1, 2}, {1, 2}, {1, 3}, {2, 3}, {3, 2}, {2, 4}, {3, 4}, {1, 4}, {4, 3}};
    for (auto &e : edges) cnt[e[0] - 1][e[1] - 1]++;
    cout << hamiltonian_paths(cnt, 0)[15][3] << '\n';  // 3 routes 1 -> 4
    return 0;
}
