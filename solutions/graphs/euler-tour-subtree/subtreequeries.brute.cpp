// Brute force for CSES 1137 Subtree Queries: root the tree at 1 once (parent array), and for every
// sum query add the values of all vertices whose path to the root passes through s. O(n * depth) per query.
#include <iostream>
#include <vector>
using namespace std;

int main() {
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
    vector<int> par(n + 1, -1), order = {1};
    par[1] = 0;
    for (size_t i = 0; i < order.size(); ++i)
        for (int v : adj[order[i]])
            if (par[v] < 0) par[v] = order[i], order.push_back(v);
    while (q--) {
        int type, s;
        cin >> type >> s;
        if (type == 1) {
            cin >> value[s];
        } else {
            long long sum = 0;
            for (int v = 1; v <= n; ++v)
                for (int u = v; u != 0; u = par[u])
                    if (u == s) { sum += value[v]; break; }
            cout << sum << '\n';
        }
    }
    return 0;
}
