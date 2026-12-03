// Problem: Shortest Routes I
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1671
// Topic: shortest paths, Dijkstra (binary heap, lazy deletion)
// Idea: one-way flights of length >= 1, so every weight is nonnegative: Dijkstra from city 1. Cities are 1..n and read
// directly; distances reach (n - 1) * 1e9 ~ 1e14, so long long.

#include <functional>
#include <iostream>
#include <queue>
#include <utility>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, m;
    cin >> n >> m;
    vector<vector<pair<int, long long>>> adj(n + 1);  // adj[a] = {(b, c)}, adj[0] unused
    for (int i = 0; i < m; ++i) {
        int a, b;
        long long c;
        cin >> a >> b >> c;
        adj[a].push_back({b, c});
    }

    const long long INF = 4e18;
    vector<long long> dist(n + 1, INF);
    priority_queue<pair<long long, int>, vector<pair<long long, int>>, greater<pair<long long, int>>> pq;
    dist[1] = 0;
    pq.push({0, 1});
    while (!pq.empty()) {
        auto [d, u] = pq.top();
        pq.pop();
        if (d != dist[u]) continue;  // stale entry
        for (auto [v, c] : adj[u]) {
            if (d + c < dist[v]) {
                dist[v] = d + c;
                pq.push({dist[v], v});
            }
        }
    }

    for (int v = 1; v <= n; ++v) cout << dist[v] << (v < n ? ' ' : '\n');
    return 0;
}
