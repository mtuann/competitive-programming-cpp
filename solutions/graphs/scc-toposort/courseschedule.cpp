// Problem: Course Schedule
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1679
// Topic: topological sort, Kahn's algorithm, directed cycle detection
// Idea: an edge a -> b means "a before b". Kahn's algorithm repeatedly takes a course whose prerequisites are all
// taken (indegree 0). If fewer than n courses are taken, the rest wait on a directed cycle: IMPOSSIBLE.
// Courses are 1..n and read directly (adj of size n + 1). O(n + m) time and memory.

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
