// Problem: Tree Matching
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1130
// Topic: greedy on a tree (leaf matching)
// Idea: some maximum matching contains the edge from a deepest leaf to its parent (exchange argument), so
// walk the BFS order from 1 backwards (children before parents) and match u with its parent whenever both
// are still free. Each vertex is decided once: O(n), no recursion. Vertices 1..n are read directly.

#include <iostream>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    cin >> n;
    vector<vector<int>> g(n + 1);
    for (int i = 0; i < n - 1; ++i) {
        int a, b;
        cin >> a >> b;
        g[a].push_back(b);
        g[b].push_back(a);
    }

    vector<int> parent(n + 1, 0), order;
    order.reserve(n);
    order.push_back(1);
    parent[1] = -1;
    for (size_t head = 0; head < order.size(); ++head) {
        int u = order[head];
        for (int v : g[u]) {
            if (v != parent[u]) {
                parent[v] = u;
                order.push_back(v);
            }
        }
    }

    vector<char> matched(n + 1, 0);
    int answer = 0;
    for (int idx = n - 1; idx >= 1; --idx) {  // order[0] = 1 has no parent
        int u = order[idx], p = parent[u];
        if (!matched[u] && !matched[p]) {
            matched[u] = matched[p] = 1;
            ++answer;
        }
    }
    cout << answer << '\n';
    return 0;
}
