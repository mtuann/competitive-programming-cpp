// Problem: Planets and Kingdoms
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1683
// Topic: strongly connected components, Tarjan's algorithm (variant of the Kosaraju solution)
// Idea: one DFS. tin[v] = discovery time, low[v] = the smallest tin reachable from v's DFS subtree using tree edges
// down and at most one edge to a vertex still on the stack. v is the root of an SCC exactly when low[v] == tin[v];
// then everything above v on the stack (v included) is that SCC. The DFS is iterative (a chain of 10^5 planets).
// Planets are 1..n and read directly; kingdoms are numbered 1..k in the order they are closed. O(n + m).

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
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < m; ++i) {
        int a, b;
        cin >> a >> b;
        adj[a].push_back(b);
    }
    vector<int> tin(n + 1, 0), low(n + 1, 0), comp(n + 1, 0), stk;
    vector<char> on_stack(n + 1, 0);
    vector<pair<int, int>> call;  // DFS call stack: (vertex, index of the next edge to try)
    int timer = 0, k = 0;
    for (int s = 1; s <= n; ++s) {
        if (tin[s]) continue;
        call.push_back({s, 0});
        tin[s] = low[s] = ++timer;
        stk.push_back(s);
        on_stack[s] = 1;
        while (!call.empty()) {
            int u = call.back().first;
            int& i = call.back().second;
            if (i < static_cast<int>(adj[u].size())) {
                int v = adj[u][i++];
                if (!tin[v]) {  // tree edge: descend
                    tin[v] = low[v] = ++timer;
                    stk.push_back(v);
                    on_stack[v] = 1;
                    call.push_back({v, 0});
                } else if (on_stack[v]) {
                    low[u] = min(low[u], tin[v]);  // edge to a vertex of an SCC that is still open
                }
            } else {
                call.pop_back();
                if (low[u] == tin[u]) {  // u is the root of its SCC: pop it
                    ++k;
                    while (true) {
                        int w = stk.back();
                        stk.pop_back();
                        on_stack[w] = 0;
                        comp[w] = k;
                        if (w == u) break;
                    }
                }
                if (!call.empty()) {
                    int p = call.back().first;
                    low[p] = min(low[p], low[u]);  // pass the low-link up the tree edge p -> u
                }
            }
        }
    }
    cout << k << '\n';
    for (int v = 1; v <= n; ++v) cout << comp[v] << (v < n ? ' ' : '\n');
    return 0;
}
