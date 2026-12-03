// Template: topological sort by Kahn's algorithm (indegree-zero queue), with cycle detection
// Signal: "a must come before b", prerequisites, a schedule that respects every dependency, "or print IMPOSSIBLE".
// Assumes: a directed graph on vertices 1..n (index 0 unused); adj has size n + 1 and adj[u] lists v once per edge u -> v,
//          read directly from a 1-based input (parallel edges and self-loops are allowed).
// Exposes: vector<int> topo_sort(adj): vertices in an order where every edge goes forward. If the result has fewer
//          than n vertices, the graph has a directed cycle; the missing vertices are those on a cycle or reachable from one.
// Complexity: O(n + m) time; O(n) extra memory (indeg, queue, order) besides the O(n + m) adjacency lists.
// Main trap: printing the order without checking order.size() == n (a cycle silently drops vertices).
// Demo input: n m, then m edges "a b" (a before b). Demo output: one valid order, or IMPOSSIBLE.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/scc-toposort/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/scc-toposort/courseschedule/

#include <iostream>
#include <queue>
#include <vector>

using namespace std;

vector<int> topo_sort(const vector<vector<int>>& adj) {
    int n = static_cast<int>(adj.size()) - 1;  // vertices 1..n
    vector<int> indeg(n + 1, 0);
    for (int u = 1; u <= n; ++u) {
        for (int v : adj[u]) {
            ++indeg[v];
        }
    }

    queue<int> q;
    for (int i = 1; i <= n; ++i) {
        if (indeg[i] == 0) {
            q.push(i);
        }
    }

    vector<int> order;
    order.reserve(n);
    while (!q.empty()) {
        int u = q.front();
        q.pop();
        order.push_back(u);
        for (int v : adj[u]) {
            if (--indeg[v] == 0) {
                q.push(v);
            }
        }
    }
    return order;  // order.size() < n  <=>  a directed cycle exists
}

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
    }
    vector<int> order = topo_sort(adj);
    if (static_cast<int>(order.size()) < n) {
        cout << "IMPOSSIBLE\n";
        return 0;
    }
    for (int i = 0; i < n; ++i) cout << order[i] << (i + 1 < n ? ' ' : '\n');
    return 0;
}
