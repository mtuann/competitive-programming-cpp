// Problem: Tree Matching
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1130
// Topic: dp, tree dp (two states per vertex)
// Idea: root at 1; skip[u] = best matching in u's subtree with u not matched to a child, take[u] = with u
// matched to exactly one child. Children are finished before parents by walking the BFS order backwards,
// so a path of 2 * 10^5 vertices needs no recursion. Vertices 1..n are read directly.

#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    cin >> n;
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < n - 1; ++i) {
        int a, b;
        cin >> a >> b;
        adj[a].push_back(b);
        adj[b].push_back(a);
    }

    vector<int> parent(n + 1, 0), order = {1};  // BFS order: parents first
    for (int i = 0; i < (int)order.size(); ++i) {
        int u = order[i];
        for (int v : adj[u])
            if (v != parent[u]) parent[v] = u, order.push_back(v);
    }

    vector<int> skip(n + 1, 0), take(n + 1, 0);
    for (int i = n - 1; i >= 0; --i) {  // children before parents
        int u = order[i];
        for (int v : adj[u])
            if (v != parent[u]) skip[u] += max(skip[v], take[v]);
        for (int v : adj[u])
            if (v != parent[u]) take[u] = max(take[u], skip[u] - max(skip[v], take[v]) + skip[v] + 1);
    }

    cout << max(skip[1], take[1]) << '\n';
    return 0;
}
