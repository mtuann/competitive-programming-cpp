// Brute force for CSES 1673 High Score (small n): the score is unbounded iff some room c lies on a closed walk of
// positive score (found by a longest-walk DP over at most n tunnels from c), room 1 reaches c and c reaches room n.
// Otherwise the best walk is a simple path, and a DFS tries every simple path from 1 to n.
#include <functional>
#include <iostream>
#include <tuple>
#include <vector>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<tuple<int, int, long long>> e(m);
    for (auto &[a, b, x] : e) cin >> a >> b >> x;
    vector<vector<bool>> reach(n + 1, vector<bool>(n + 1, false));
    for (int v = 1; v <= n; ++v) reach[v][v] = true;
    for (auto [a, b, x] : e) reach[a][b] = true;
    for (int k = 1; k <= n; ++k)
        for (int i = 1; i <= n; ++i)
            for (int j = 1; j <= n; ++j)
                if (reach[i][k] && reach[k][j]) reach[i][j] = true;
    const long long NONE = -4e18;
    for (int c = 1; c <= n; ++c) {
        if (!reach[1][c] || !reach[c][n]) continue;
        vector<long long> best(n + 1, NONE);  // best score of a walk c -> v with at most r tunnels
        best[c] = 0;
        bool positive = false;
        for (int r = 1; r <= n; ++r) {
            vector<long long> nb = best;
            for (auto [a, b, x] : e)
                if (best[a] != NONE && best[a] + x > nb[b]) nb[b] = best[a] + x;
            best = nb;
            if (best[c] > 0) positive = true;
        }
        if (positive) {
            cout << -1 << '\n';
            return 0;
        }
    }
    long long ans = NONE;
    vector<bool> on(n + 1, false);
    function<void(int, long long)> dfs = [&](int u, long long s) {
        if (u == n) ans = max(ans, s);
        on[u] = true;
        for (auto [a, b, x] : e)
            if (a == u && !on[b]) dfs(b, s + x);
        on[u] = false;
    };
    dfs(1, 0);
    cout << ans << '\n';
    return 0;
}
