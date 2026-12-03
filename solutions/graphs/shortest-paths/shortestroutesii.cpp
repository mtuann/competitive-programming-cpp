// Problem: Shortest Routes II
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1672
// Topic: shortest paths, Floyd-Warshall (all pairs)
// Idea: n <= 500 and up to 1e5 queries, so precompute every pair once: Floyd-Warshall in O(n^3) = 1.25e8 simple steps.
// Cities are 1..n and read directly; two-way roads fill both d[a][b] and d[b][a]; parallel roads keep the shortest.

#include <iostream>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, m, q;
    cin >> n >> m >> q;
    const long long INF = 4e18;
    vector<vector<long long>> d(n + 1, vector<long long>(n + 1, INF));
    for (int v = 1; v <= n; ++v) d[v][v] = 0;
    for (int i = 0; i < m; ++i) {
        int a, b;
        long long c;
        cin >> a >> b >> c;
        if (c < d[a][b]) d[a][b] = d[b][a] = c;
    }

    for (int k = 1; k <= n; ++k)
        for (int i = 1; i <= n; ++i) {
            if (d[i][k] == INF) continue;
            for (int j = 1; j <= n; ++j)
                if (d[k][j] != INF && d[i][k] + d[k][j] < d[i][j]) d[i][j] = d[i][k] + d[k][j];
        }

    while (q--) {
        int a, b;
        cin >> a >> b;
        cout << (d[a][b] == INF ? -1 : d[a][b]) << '\n';
    }
    return 0;
}
