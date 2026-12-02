// Template: BFS
// Signal: unweighted shortest path or layer exploration on a graph/grid.
// Assumes: every edge has equal unit cost and the first visit gives optimal distance; vertices are 1..n (adj has n + 1 lists,
//          adj[0] unused), so a judge's 1-based edges are read directly.
// Exposes: one queue-based shortest-path skeleton with dist (-1 = not found) and parent (0 = none) arrays.
// Complexity: O(n + m).
// Main trap: slipping weighted edges into the same loop and trusting level order anyway.
// Demo input: n m, then m undirected edges "u v" (1 <= u, v <= n), then the source.
// Demo output: dist[1..n] on one line (-1 = unreachable), parent[1..n] on the next (0 = source or unreachable).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/bfs-dfs/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/bfs-dfs/messageroute/

#include <iostream>
#include <queue>
#include <vector>

using namespace std;

int main() {
    int vertices, edges;
    cin >> vertices >> edges;
    vector<vector<int>> adj(vertices + 1);  // adj[0] stays empty
    for (int i = 0; i < edges; ++i) {
        int a, b;
        cin >> a >> b;
        adj[a].push_back(b);
        adj[b].push_back(a);
    }
    int source;
    cin >> source;

    int n = static_cast<int>(adj.size()) - 1;  // vertices 1..n
    vector<int> dist(n + 1, -1), parent(n + 1, 0);  // dist -1 = not found yet, parent 0 = none
    queue<int> q;

    dist[source] = 0;
    q.push(source);

    while (!q.empty()) {
        int u = q.front();
        q.pop();
        for (int v : adj[u]) {
            if (dist[v] != -1) {
                continue;
            }
            dist[v] = dist[u] + 1;
            parent[v] = u;
            q.push(v);
        }
    }

    for (int v = 1; v <= n; ++v) cout << dist[v] << (v < n ? ' ' : '\n');
    for (int v = 1; v <= n; ++v) cout << parent[v] << (v < n ? ' ' : '\n');
    return 0;
}
