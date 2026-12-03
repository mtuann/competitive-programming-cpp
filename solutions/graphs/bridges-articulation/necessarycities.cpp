// Problem: Necessary Cities
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/2077
// Topic: articulation points (cut vertices), low-link, DFS tree
// Idea: one iterative DFS from city 1 computes tin and low. A non-root city p is necessary when some DFS
// child v has low[v] >= tin[p]; the root is necessary when it has at least two DFS children.
// Cities are 1..n, read directly; the answer is printed in increasing order (any order is accepted).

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
    vector<char> is_cut(n + 1, 0);
    int timer = 0, root_children = 0;
    tin[1] = low[1] = timer++;  // the graph is connected: one DFS from city 1 reaches everything
    st.push_back(1);
    while (!st.empty()) {
        int v = st.back();
        if (it[v] < (int)adj[v].size()) {
            auto [to, id] = adj[v][it[v]++];
            if (id == parent_edge[v]) continue;
            if (tin[to] == -1) {
                parent_edge[to] = id;
                if (v == 1) ++root_children;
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
        if (p != 1 && low[v] >= tin[p]) is_cut[p] = 1;  // non-root rule
    }
    if (root_children >= 2) is_cut[1] = 1;              // root rule

    vector<int> ans;
    for (int v = 1; v <= n; ++v)
        if (is_cut[v]) ans.push_back(v);
    cout << ans.size() << '\n';
    for (size_t i = 0; i < ans.size(); ++i) cout << ans[i] << (i + 1 < ans.size() ? ' ' : '\n');
    if (ans.empty()) cout << '\n';
    return 0;
}
