// Problem: Subordinates
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1674
// Topic: trees, rooting, subtree sizes
// Idea: the bosses form a tree rooted at the director (employee 1). The number of
// subordinates of u is the size of u's subtree minus 1. Take the employees in BFS
// order from the root (every boss before its direct subordinates), then walk that
// order backwards and add each subtree size into the boss: children are finished
// before their parent. No recursion, so a chain of 2 * 10^5 employees is safe.
// Indices: employees 1..n as in the input (the director is 1), arrays of size n + 1; no conversion.

#include <iostream>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    cin >> n;
    vector<int> boss(n + 1, 0);
    vector<vector<int>> children(n + 1);
    for (int i = 2; i <= n; ++i) {
        cin >> boss[i];
        children[boss[i]].push_back(i);
    }

    vector<int> order;
    order.reserve(n);
    order.push_back(1);
    for (int i = 0; i < static_cast<int>(order.size()); ++i) {
        for (int v : children[order[i]]) order.push_back(v);
    }

    vector<int> sub(n + 1, 1);
    for (int i = n - 1; i > 0; --i) {
        int v = order[i];
        sub[boss[v]] += sub[v];
    }

    for (int u = 1; u <= n; ++u) {
        cout << sub[u] - 1 << (u < n ? ' ' : '\n');
    }
    return 0;
}
