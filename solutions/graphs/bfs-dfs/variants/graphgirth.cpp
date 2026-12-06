// Problem: Graph Girth (edge-deletion version)
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1707
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/bfs-dfs/graphgirth/
// Limits: 1 <= n <= 2500, 1 <= m <= 5000, no repeated edges; print the length of a shortest cycle, or -1.
// Idea: a shortest cycle through the edge a - b is that edge plus a shortest a-b path that does not use it.
// For every edge id e, BFS from a in the graph without e (skip the edge by its id) and stop as soon as b is
// reached or the BFS layer can no longer improve the best answer. O(m (n + m)) = 3.75e7 steps at the limits.
// Nodes are 1..n, read directly; edges are numbered 0..m-1.

#include <iostream>
#include <utility>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, m;
    cin >> n >> m;
    vector<pair<int, int>> edge(m);
    vector<vector<pair<int, int>>> adj(n + 1);  // (neighbor, edge id)
    for (int i = 0; i < m; ++i) {
        int a, b;
        cin >> a >> b;
        edge[i] = {a, b};
        adj[a].push_back({b, i});
        adj[b].push_back({a, i});
    }

    const int INF = 1e9;
    int best = INF;
    vector<int> dist(n + 1, -1), q(n);
    for (int e = 0; e < m; ++e) {
        auto [a, b] = edge[e];
        int head = 0, tail = 0;
        q[tail++] = a;
        dist[a] = 0;
        while (head < tail && dist[b] == -1) {
            int u = q[head++];
            if (dist[u] + 2 >= best) break;  // the cycle would be dist[u] + 1 + 1 or longer: no improvement
            for (auto [v, id] : adj[u]) {
                if (id == e || dist[v] != -1) continue;
                dist[v] = dist[u] + 1;
                q[tail++] = v;
            }
        }
        if (dist[b] != -1) best = min(best, dist[b] + 1);
        for (int i = 0; i < tail; ++i) dist[q[i]] = -1;  // reset only the visited nodes
    }
    cout << (best == INF ? -1 : best) << '\n';
    return 0;
}
