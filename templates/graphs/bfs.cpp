// Template: BFS
// Signal: unweighted shortest path or layer exploration on a graph/grid.
// Assumes: every edge has equal unit cost and the first visit gives optimal distance; vertices are 0-based, 0..n-1.
// Exposes: one queue-based shortest-path skeleton with dist and parent arrays.
// Complexity: O(n + m).
// Main trap: slipping weighted edges into the same loop and trusting level order anyway.
// Demo input: n m, then m undirected edges "u v" (0-based), then the source.
// Demo output: dist[0..n-1] on one line (-1 = unreachable), parent[0..n-1] on the next.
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
    vector<vector<int>> graph(vertices);
    for (int i = 0; i < edges; ++i) {
        int a, b;
        cin >> a >> b;
        graph[a].push_back(b);
        graph[b].push_back(a);
    }
    int source;
    cin >> source;

    int n = static_cast<int>(graph.size());
    vector<int> dist(n, -1), parent(n, -1);
    queue<int> q;

    dist[source] = 0;
    q.push(source);

    while (!q.empty()) {
        int u = q.front();
        q.pop();
        for (int v : graph[u]) {
            if (dist[v] != -1) {
                continue;
            }
            dist[v] = dist[u] + 1;
            parent[v] = u;
            q.push(v);
        }
    }

    for (int v = 0; v < n; ++v) cout << dist[v] << (v + 1 < n ? ' ' : '\n');
    for (int v = 0; v < n; ++v) cout << parent[v] << (v + 1 < n ? ' ' : '\n');
    return 0;
}
