// Brute force for CSES 2134 Path Queries II: root the tree at 1 with a BFS (parent, depth), then for every query
// climb both ends to their common ancestor and take the maximum of the values seen. O(n) per query: small inputs only.
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    vector<long long> w(n + 1);
    for (int i = 1; i <= n; ++i) cin >> w[i];
    vector<vector<int>> g(n + 1);
    for (int i = 0; i < n - 1; ++i) {
        int a, b;
        cin >> a >> b;
        g[a].push_back(b), g[b].push_back(a);
    }
    vector<int> par(n + 1, 0), dep(n + 1, -1), order = {1};
    dep[1] = 0;
    for (size_t i = 0; i < order.size(); ++i)
        for (int v : g[order[i]])
            if (dep[v] < 0) dep[v] = dep[order[i]] + 1, par[v] = order[i], order.push_back(v);
    while (q--) {
        int t, a, b;
        cin >> t >> a >> b;
        if (t == 1) {
            w[a] = b;
            continue;
        }
        long long r = max(w[a], w[b]);
        while (a != b) {
            if (dep[a] < dep[b]) swap(a, b);
            a = par[a];
            r = max(r, w[a]);
        }
        cout << r << '\n';
    }
    return 0;
}
