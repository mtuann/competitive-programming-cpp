// Problem: Planets and Kingdoms
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1683
// Topic: strongly connected components, Kosaraju's algorithm
// Idea: two planets are in the same kingdom exactly when each can reach the other, so the kingdoms are the SCCs.
// Kosaraju labels them 1..count. Planets are 1..n and read directly. O(n + m) time and memory.

#include <iostream>
#include <vector>

using namespace std;

struct SCC {
    int count = 0;
    vector<int> comp;  // comp[v] in 1..count; edge u -> v  =>  comp[u] <= comp[v]
};
SCC kosaraju(const vector<vector<int>>& adj) {
    int n = static_cast<int>(adj.size()) - 1;  // vertices 1..n
    vector<vector<int>> radj(n + 1);
    for (int u = 1; u <= n; ++u) {
        for (int v : adj[u]) radj[v].push_back(u);
    }

    // Pass 1: DFS on adj with an explicit stack; order lists the vertices by finish time.
    vector<int> order, it(n + 1, 0), st;
    vector<char> seen(n + 1, 0);
    order.reserve(n);
    for (int s = 1; s <= n; ++s) {
        if (seen[s]) continue;
        seen[s] = 1;
        st.push_back(s);
        while (!st.empty()) {
            int u = st.back();
            if (it[u] < static_cast<int>(adj[u].size())) {
                int v = adj[u][it[u]++];
                if (!seen[v]) {
                    seen[v] = 1;
                    st.push_back(v);
                }
            } else {
                order.push_back(u);  // u finishes: everything reachable from u is done
                st.pop_back();
            }
        }
    }

    // Pass 2: on radj, start from the latest finish; each search collects exactly one SCC.
    SCC r;
    r.comp.assign(n + 1, 0);
    for (int i = n - 1; i >= 0; --i) {
        int s = order[i];
        if (r.comp[s]) continue;
        r.comp[s] = ++r.count;
        st.push_back(s);
        while (!st.empty()) {
            int u = st.back();
            st.pop_back();
            for (int v : radj[u]) {
                if (!r.comp[v]) {
                    r.comp[v] = r.count;
                    st.push_back(v);
                }
            }
        }
    }
    return r;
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
    SCC r = kosaraju(adj);
    cout << r.count << '\n';
    for (int v = 1; v <= n; ++v) cout << r.comp[v] << (v < n ? ' ' : '\n');
    return 0;
}
