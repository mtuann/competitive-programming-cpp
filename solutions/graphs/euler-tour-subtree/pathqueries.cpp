// Problem: Path Queries
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1138
// Topic: Euler tour (DFS entry order), subtree range add + point query, Fenwick tree over differences
// Idea: the value of s counts in the root path of exactly the vertices of the subtree of s, the interval
// [tin[s], tout[s]]. Keep a Fenwick tree over a difference array D: adding x to every root-path sum in the
// subtree of s is D[tin[s]] += x, D[tout[s] + 1] -= x, and the root-path sum of s is the prefix sum of D up
// to tin[s]. Vertices 1..n read directly; iterative DFS.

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

    Fenwick diff(n + 1);  // position n + 1 receives the "-x" of subtrees that end at n
    auto subtree_add = [&](int s, long long x) {
        diff.add(tin[s], x);
        diff.add(tout[s] + 1, -x);
    };
    for (int v = 1; v <= n; ++v) subtree_add(v, value[v]);
    while (q--) {
        int type, s;
        cin >> type >> s;
        if (type == 1) {
            long long x;
            cin >> x;
            subtree_add(s, x - value[s]);
            value[s] = x;
        } else {
            cout << diff.sum_prefix(tin[s]) << '\n';
        }
    }
    return 0;
}
