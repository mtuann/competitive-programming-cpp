// Problem: Course Schedule
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1679
// Topic: topological sort by DFS (reverse post-order), directed cycle detection by three colors
// Idea: variant of the Kahn solution. A DFS finishes a course only after every course that must come after it is
// finished, so listing the courses by decreasing finish time gives a valid order. Colors: 0 = not visited,
// 1 = on the current DFS path, 2 = finished. An edge into a color-1 course closes a directed cycle: IMPOSSIBLE.
// The DFS is iterative (a chain of 10^5 courses would be a deep recursion). Courses 1..n read directly.
// O(n + m) time and memory.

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
    vector<int> color(n + 1, 0), order;
    order.reserve(n);
    vector<pair<int, int>> st;  // (course, index of the next edge to try)
    for (int s = 1; s <= n; ++s) {
        if (color[s]) continue;
        color[s] = 1;
        st.push_back({s, 0});
        while (!st.empty()) {
            auto& [u, i] = st.back();
            if (i < static_cast<int>(adj[u].size())) {
                int v = adj[u][i++];
                if (color[v] == 1) {  // back edge: v is on the current path, so v ->...-> u -> v is a cycle
                    cout << "IMPOSSIBLE\n";
                    return 0;
                }
                if (color[v] == 0) {
                    color[v] = 1;
                    st.push_back({v, 0});  // invalidates u and i; they are not used again in this iteration
                }
            } else {
                color[u] = 2;
                order.push_back(u);  // post-order: every course after u is already listed
                st.pop_back();
            }
        }
    }
    reverse(order.begin(), order.end());
    for (int i = 0; i < n; ++i) cout << order[i] << (i + 1 < n ? ' ' : '\n');
    return 0;
}
