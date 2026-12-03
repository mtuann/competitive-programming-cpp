// Problem: Subtree Queries
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1137
// Topic: Euler tour (DFS entry order), subtree intervals, Fenwick tree
// Idea: number the vertices in DFS entry order from the root 1 (tin[u] = 1..n); the subtree of u is the
// interval [tin[u], tout[u]], tout[u] = the last entry time inside it. Store value[u] at position tin[u]
// of a Fenwick tree: "set value of s to x" is a point delta at tin[s], "sum of subtree of s" a range sum.
// Vertices 1..n read directly; the DFS uses an explicit stack (a chain of 2 * 10^5 is fine).

#include <iostream>
#include <vector>

using namespace std;

struct Fenwick {
    int n;
    vector<long long> bit;
    explicit Fenwick(int n) : n(n), bit(n + 1, 0) {}
    void add(int idx, long long delta) {
        for (; idx <= n; idx += idx & -idx) bit[idx] += delta;
    }
    long long sum_prefix(int idx) const {
        long long result = 0;
        for (; idx > 0; idx -= idx & -idx) result += bit[idx];
        return result;
    }
    long long sum_range(int l, int r) const { return sum_prefix(r) - sum_prefix(l - 1); }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    cin >> n >> q;
    vector<long long> value(n + 1);
    for (int v = 1; v <= n; ++v) cin >> value[v];
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < n - 1; ++i) {
        int a, b;
        cin >> a >> b;
        adj[a].push_back(b);
        adj[b].push_back(a);
    }

    vector<int> tin(n + 1, 0), tout(n + 1, 0), parent(n + 1, 0), next(n + 1, 0);
    vector<int> stack = {1};
    int timer = 0;
    tin[1] = ++timer;
    while (!stack.empty()) {
        int u = stack.back();
        if (next[u] < static_cast<int>(adj[u].size())) {
            int v = adj[u][next[u]++];
            if (v == parent[u]) continue;
            parent[v] = u;
            tin[v] = ++timer;
            stack.push_back(v);
        } else {
            tout[u] = timer;
            stack.pop_back();
        }
    }

    Fenwick fw(n);
    for (int v = 1; v <= n; ++v) fw.add(tin[v], value[v]);
    while (q--) {
        int type, s;
        cin >> type >> s;
        if (type == 1) {
            long long x;
            cin >> x;
            fw.add(tin[s], x - value[s]);  // assignment = add the difference
            value[s] = x;
        } else {
            cout << fw.sum_range(tin[s], tout[s]) << '\n';
        }
    }
    return 0;
}
