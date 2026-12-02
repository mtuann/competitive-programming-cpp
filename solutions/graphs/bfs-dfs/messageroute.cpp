// Problem: Message Route
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1667
// Topic: BFS, unweighted shortest path, path reconstruction
// Idea: BFS from computer 1. The first visit to each node gives a shortest path in
// an unweighted graph, so storing that predecessor is enough to reconstruct one
// shortest route to computer n.
// Indices: vertices are 0-based (computer 1 is vertex 0); the input is converted once, the output back.

#include <algorithm>
#include <iostream>
#include <queue>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, m;
    cin >> n >> m;

    vector<vector<int>> adj(n);
    for (int i = 0; i < m; ++i) {
        int a, b;
        cin >> a >> b;
        --a, --b;  // 1-based computers -> 0-based vertices, once
        adj[a].push_back(b);
        adj[b].push_back(a);
    }

    int s = 0, t = n - 1;          // computer 1 and computer n
    vector<int> parent(n, -1);     // -1 = not found yet
    queue<int> q;
    parent[s] = s;                 // the source is found; its own parent marks "no predecessor"
    q.push(s);

    while (!q.empty() && parent[t] == -1) {
        int u = q.front();
        q.pop();
        for (int v : adj[u]) {
            if (parent[v] != -1) {
                continue;
            }
            parent[v] = u;
            q.push(v);
        }
    }

    if (parent[t] == -1) {
        cout << "IMPOSSIBLE\n";
        return 0;
    }

    vector<int> path = {t};
    for (int v = t; v != s; v = parent[v]) {
        path.push_back(parent[v]);
    }
    reverse(path.begin(), path.end());

    cout << path.size() << '\n';
    for (int i = 0; i < static_cast<int>(path.size()); ++i) {
        if (i) {
            cout << ' ';
        }
        cout << path[i] + 1;  // back to the judge's 1-based labels
    }
    cout << '\n';
    return 0;
}
