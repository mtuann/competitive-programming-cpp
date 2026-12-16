// Brute force for CF 95E Lucky Country: components by BFS (no DSU), then a plain 0/1 "fewest components for
// total w" DP with one item per component (no grouping of equal sizes); O(n * number of components).
#include <iostream>
#include <queue>
#include <vector>
using namespace std;

bool lucky(int x) {
    for (; x > 0; x /= 10)
        if (x % 10 != 4 && x % 10 != 7) return false;
    return true;
}

int main() {
    int n, m;
    cin >> n >> m;
    vector<vector<int>> g(n + 1);
    for (int i = 0; i < m; ++i) {
        int u, v;
        cin >> u >> v;
        g[u].push_back(v);
        g[v].push_back(u);
    }
    vector<int> sizes;
    vector<bool> seen(n + 1, false);
    for (int s = 1; s <= n; ++s) {
        if (seen[s]) continue;
        int size = 0;
        queue<int> q;
        q.push(s);
        seen[s] = true;
        while (!q.empty()) {
            int v = q.front();
            q.pop();
            ++size;
            for (int w : g[v])
                if (!seen[w]) seen[w] = true, q.push(w);
        }
        sizes.push_back(size);
    }
    const int INF = 1 << 29;
    vector<int> dp(n + 1, INF);
    dp[0] = 0;
    for (int s : sizes)
        for (int w = n; w >= s; --w) dp[w] = min(dp[w], dp[w - s] + 1);
    int best = -1;
    for (int w = 1; w <= n; ++w)
        if (lucky(w) && dp[w] < INF && (best == -1 || dp[w] - 1 < best)) best = dp[w] - 1;
    cout << best << '\n';
    return 0;
}
