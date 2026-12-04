// Brute force for Luogu P4719: after every update, run the plain tree DP (f0 = v not taken, f1 = v taken)
// over the whole tree again. O(n) per update, O(n m) in all.
#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n, m;
    if (!(cin >> n >> m)) return 0;
    vector<long long> w(n + 1);
    for (int i = 1; i <= n; ++i) cin >> w[i];
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < n - 1; ++i) {
        int u, v;
        cin >> u >> v;
        adj[u].push_back(v);
        adj[v].push_back(u);
    }
    vector<int> order{1}, parent(n + 1, 0);
    for (size_t i = 0; i < order.size(); ++i)
        for (int u : adj[order[i]])
            if (u != parent[order[i]]) parent[u] = order[i], order.push_back(u);
    while (m--) {
        int x;
        long long y;
        cin >> x >> y;
        w[x] = y;
        vector<long long> f0(n + 1, 0), f1(n + 1, 0);
        for (int i = n - 1; i >= 0; --i) {
            int v = order[i];
            f1[v] += w[v];
            if (parent[v]) f0[parent[v]] += max(f0[v], f1[v]), f1[parent[v]] += f0[v];
        }
        cout << max(f0[1], f1[1]) << '\n';
    }
}
