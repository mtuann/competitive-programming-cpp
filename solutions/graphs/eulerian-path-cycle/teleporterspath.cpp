// Problem: Teleporters Path
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1693
// Topic: Eulerian path in a directed graph, Hierholzer, in/out balance
// Idea: a route from level 1 to level n using every teleporter once is an Eulerian path from 1 to n:
// out[1] = in[1] + 1, in[n] = out[n] + 1, every other level balanced, and all teleporters reachable
// from 1. Check the balances, run iterative Hierholzer from 1 and accept only m + 1 levels.
// Levels are 1..n, read directly.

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
    vector<int> in(n + 1, 0), out(n + 1, 0);
    for (int i = 0; i < m; ++i) {
        int a, b;
        cin >> a >> b;
        adj[a].push_back(b);
        ++out[a], ++in[b];
    }

    bool ok = out[1] - in[1] == 1 && in[n] - out[n] == 1;
    for (int v = 2; v < n; ++v)
        if (in[v] != out[v]) ok = false;
    if (!ok) {
        cout << "IMPOSSIBLE\n";
        return 0;
    }

    vector<int> ptr(n + 1, 0), st = {1}, route;
    while (!st.empty()) {
        int v = st.back();
        if (ptr[v] == (int)adj[v].size()) {
            route.push_back(v);
            st.pop_back();
        } else {
            st.push_back(adj[v][ptr[v]++]);  // a directed edge sits in one list: no "used" array needed
        }
    }

    if ((int)route.size() != m + 1) {  // some teleporter cannot be reached from level 1
        cout << "IMPOSSIBLE\n";
        return 0;
    }
    reverse(route.begin(), route.end());
    for (int i = 0; i <= m; ++i) cout << route[i] << (i == m ? '\n' : ' ');
    return 0;
}
