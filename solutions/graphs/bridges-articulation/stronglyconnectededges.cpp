// Problem: Strongly Connected Edges
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/2177
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/bridges-articulation/stronglyconnectededges/
// Limits: 1 <= n <= 1e5, 1 <= m <= 2e5, simple graph; print the m roads oriented (any valid answer), or IMPOSSIBLE.
// Idea (Robbins' theorem): a strong orientation exists iff the graph is connected and has no bridge. One
// iterative DFS from node 1: orient every tree edge downward (parent -> child) and every back edge upward
// (descendant -> ancestor); the low-link bridge test low[v] > tin[p] detects the impossible case.
// Nodes are 1..n, read directly; the answer keeps the input order of the edges.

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
    vector<vector<pair<int, int>>> adj(n + 1);  // {neighbor, edge id}
    for (int id = 0; id < m; ++id) {
        int a, b;
        cin >> a >> b;
        adj[a].push_back({b, id});
        adj[b].push_back({a, id});
    }

    vector<int> tin(n + 1, -1), low(n + 1), parent_edge(n + 1, -1), it(n + 1, 0), st;
    vector<pair<int, int>> dir(m);  // dir[id] = {from, to}
    bool ok = true;
    int timer = 0;
    tin[1] = low[1] = timer++;
    st.push_back(1);
    while (!st.empty()) {
        int v = st.back();
        if (it[v] < (int)adj[v].size()) {
            auto [to, id] = adj[v][it[v]++];
            if (id == parent_edge[v]) continue;
            if (tin[to] == -1) {                 // tree edge: downward
                parent_edge[to] = id;
                dir[id] = {v, to};
                tin[to] = low[to] = timer++;
                st.push_back(to);
            } else if (tin[to] < tin[v]) {       // back edge: from the descendant v up to the ancestor to
                dir[id] = {v, to};
                low[v] = min(low[v], tin[to]);
            }                                    // tin[to] > tin[v]: the same back edge seen from above
            continue;
        }
        st.pop_back();
        if (st.empty()) continue;
        int p = st.back();
        low[p] = min(low[p], low[v]);
        if (low[v] > tin[p]) ok = false;         // p - v is a bridge
    }
    for (int v = 1; v <= n; ++v)
        if (tin[v] == -1) ok = false;            // not connected

    if (!ok) {
        cout << "IMPOSSIBLE\n";
        return 0;
    }
    for (auto [a, b] : dir) cout << a << ' ' << b << '\n';
    return 0;
}
