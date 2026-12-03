// Problem: Necessary Roads
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/2076
// Topic: bridges, low-link, DFS tree
// Idea: one iterative DFS from city 1 computes tin and low; a tree edge p - v is a necessary road
// exactly when low[v] > tin[p]. Cities are 1..n, read directly. Bridges are printed as "a b" with
// a < b, sorted (any order is accepted; sorting makes the output easy to compare).

#include <algorithm>
#include <iostream>
#include <utility>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, m;
    cin >> n >> m;
    vector<vector<pair<int, int>>> adj(n + 1);  // {neighbour, road id}
    for (int id = 0; id < m; ++id) {
        int a, b;
        cin >> a >> b;
        adj[a].push_back({b, id});
        adj[b].push_back({a, id});
    }

    vector<int> tin(n + 1, -1), low(n + 1), parent_edge(n + 1, -1), it(n + 1, 0), st;
    vector<pair<int, int>> bridges;
    int timer = 0;
    tin[1] = low[1] = timer++;  // the graph is connected: one DFS from city 1 reaches everything
    st.push_back(1);
    while (!st.empty()) {
        int v = st.back();
        if (it[v] < (int)adj[v].size()) {
            auto [to, id] = adj[v][it[v]++];
            if (id == parent_edge[v]) continue;
            if (tin[to] == -1) {
                parent_edge[to] = id;
                tin[to] = low[to] = timer++;
                st.push_back(to);
            } else {
                low[v] = min(low[v], tin[to]);
            }
            continue;
        }
        st.pop_back();
        if (st.empty()) continue;
        int p = st.back();
        low[p] = min(low[p], low[v]);
        if (low[v] > tin[p]) bridges.push_back({min(p, v), max(p, v)});
    }

    sort(bridges.begin(), bridges.end());
    cout << bridges.size() << '\n';
    for (auto [a, b] : bridges) cout << a << ' ' << b << '\n';
    return 0;
}
