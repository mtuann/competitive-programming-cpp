// Problem: Jogging Trails (UVa 10296)
// Judge: UVa
// Source URL: https://onlinejudge.org/external/102/10296.pdf
// Topic: Chinese postman (route inspection), Floyd-Warshall, bitmask DP matching on the odd vertices
// Idea: a closed walk through every trail exists without repeats iff every degree is even (the trails are connected).
// Repeating trails adds parallel copies; the cheapest copies that make every degree even form shortest paths that pair
// up the odd vertices. Answer = sum of all lengths + min-weight perfect matching of the odd vertices under the
// shortest-path distance. n <= 15 gives at most 14 odd vertices: DP over subsets, 2^14 states.
// Several test cases, ended by a line "0". Stations 1..n read directly; self-loops add 2 to one degree.

#include <algorithm>
#include <iostream>
#include <limits>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    const long long INF = numeric_limits<long long>::max() / 4;
    int n, m;
    while (cin >> n && n != 0) {
        cin >> m;
        vector<vector<long long>> d(n + 1, vector<long long>(n + 1, INF));
        vector<int> deg(n + 1, 0);
        long long total = 0;
        for (int v = 1; v <= n; ++v) d[v][v] = 0;
        for (int i = 0; i < m; ++i) {
            int a, b;
            long long w;
            cin >> a >> b >> w;
            total += w;
            deg[a]++, deg[b]++;
            d[a][b] = min(d[a][b], w);
            d[b][a] = min(d[b][a], w);
        }
        for (int k = 1; k <= n; ++k)
            for (int i = 1; i <= n; ++i)
                for (int j = 1; j <= n; ++j)
                    if (d[i][k] < INF && d[k][j] < INF) d[i][j] = min(d[i][j], d[i][k] + d[k][j]);
        vector<int> odd;
        for (int v = 1; v <= n; ++v)
            if (deg[v] % 2) odd.push_back(v);
        int k = odd.size();
        vector<long long> dp(1 << k, INF);
        dp[0] = 0;
        for (int mask = 1; mask < (1 << k); ++mask) {
            if (__builtin_popcount(mask) % 2) continue;
            int i = __builtin_ctz(mask);  // pair the lowest odd vertex left with some other one
            for (int j = i + 1; j < k; ++j)
                if (mask >> j & 1) dp[mask] = min(dp[mask], dp[mask ^ (1 << i) ^ (1 << j)] + d[odd[i]][odd[j]]);
        }
        cout << total + dp[(1 << k) - 1] << '\n';
    }
    return 0;
}
