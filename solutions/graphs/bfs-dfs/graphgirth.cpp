// Problem: Graph Girth
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1707
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/bfs-dfs/graphgirth/
// Limits: 1 <= n <= 2500, 1 <= m <= 5000, no repeated edges; print the length of a shortest cycle, or -1.
// Idea: BFS from every node s. Every edge u - v that is not the BFS tree edge into u closes a closed walk
// s ~> u - v ~> s of length dist[u] + dist[v] + 1, which contains a cycle at most that long; when s lies on a
// shortest cycle, some edge gives exactly its length. O(n (n + m)): at most 2.5e7 adjacency-entry reads.
// Nodes are 1..n, read directly.

#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, m;
    cin >> n >> m;
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < m; ++i) {
        int a, b;
        cin >> a >> b;
        adj[a].push_back(b);
        adj[b].push_back(a);
    }

    const int INF = 1e9;
    int best = INF;
    vector<int> dist(n + 1), parent(n + 1), q(n);
    for (int s = 1; s <= n; ++s) {
        fill(dist.begin(), dist.end(), -1);
        dist[s] = 0, parent[s] = 0;
        int head = 0, tail = 0;
        q[tail++] = s;
        while (head < tail) {
            int u = q[head++];
            if (2 * dist[u] >= best) break;               // every later candidate is at least 2·dist[u]
            for (int v : adj[u]) {
                if (dist[v] == -1) {
                    dist[v] = dist[u] + 1;
                    parent[v] = u;
                    q[tail++] = v;
                } else if (v != parent[u]) {               // a non-tree edge: closes a cycle
                    best = min(best, dist[u] + dist[v] + 1);
                }
            }
        }
    }
    cout << (best == INF ? -1 : best) << '\n';
    return 0;
}
