// Brute force for VN SPOJ QOS: Tmin from Floyd-Warshall, Cmin = the smallest channel delay. List
// every walk from 1 that ends at t with total delay <= Tmin + Cmin (walks, not only simple paths:
// delays are positive, so the search is finite), sort them as vectors (a proper prefix is smaller,
// as in the statement) and print the k-th, or -1. Small inputs only.
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int n, m, t;
long long k, limit;
vector<vector<pair<int, int>>> g;
vector<vector<int>> walks;
vector<int> cur;

void go(int u, long long used) {
    if (u == t) walks.push_back(cur);
    for (auto [v, w] : g[u])
        if (used + w <= limit) cur.push_back(v), go(v, used + w), cur.pop_back();
}

int main() {
    cin >> n >> m >> t >> k;
    g.assign(n + 1, {});
    const long long INF = 1LL << 50;
    vector<vector<long long>> d(n + 1, vector<long long>(n + 1, INF));
    for (int i = 1; i <= n; ++i) d[i][i] = 0;
    long long cmin = INF;
    for (int i = 0; i < m; ++i) {
        int u, v, w;
        cin >> u >> v >> w;
        g[u].push_back({v, w});
        d[u][v] = min(d[u][v], (long long)w);
        cmin = min(cmin, (long long)w);
    }
    for (int x = 1; x <= n; ++x)
        for (int i = 1; i <= n; ++i)
            for (int j = 1; j <= n; ++j) d[i][j] = min(d[i][j], d[i][x] + d[x][j]);
    if (d[1][t] >= INF) {
        cout << -1 << '\n';
        return 0;
    }
    if (m == 0) cmin = 0;
    limit = d[1][t] + cmin;
    cur = {1};
    go(1, 0);
    sort(walks.begin(), walks.end());
    if ((long long)walks.size() < k) {
        cout << -1 << '\n';
        return 0;
    }
    auto &p = walks[k - 1];
    cout << p.size() << '\n';
    for (size_t i = 0; i < p.size(); ++i) cout << p[i] << " \n"[i + 1 == p.size()];
}
