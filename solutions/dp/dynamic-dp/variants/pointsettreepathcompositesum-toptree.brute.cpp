// Brute force for Point Set Tree Path Composite Sum (Fixed Root), static top tree kit (a copy of
// pointsettreepathcompositesum.brute.cpp): after every update, walk from the root and
// compute P(y) for every vertex directly from the definition (compose the path functions), O(N) per query
// with an explicit path for each vertex (O(N * depth)).
#include <cstdint>
#include <iostream>
#include <vector>

using namespace std;
static constexpr uint64_t MOD = 998244353;

int main() {
    int n, q;
    cin >> n >> q;
    vector<uint64_t> a(n), b(n - 1 > 0 ? n - 1 : 0), c(b.size());
    for (auto& x : a) cin >> x;
    vector<vector<pair<int, int>>> adj(n);
    for (int i = 0; i + 1 < n; ++i) {
        int u, v;
        cin >> u >> v >> b[i] >> c[i];
        adj[u].push_back({v, i});
        adj[v].push_back({u, i});
    }
    vector<int> par(n, -1), pe(n, -1), order{0};
    vector<bool> seen(n, false);
    seen[0] = true;
    for (size_t i = 0; i < order.size(); ++i)
        for (auto [u, e] : adj[order[i]])
            if (!seen[u]) seen[u] = true, par[u] = order[i], pe[u] = e, order.push_back(u);
    while (q--) {
        int type;
        cin >> type;
        if (type == 0) {
            int w;
            cin >> w >> a[w];
        } else {
            int e;
            cin >> e >> b[e] >> c[e];
        }
        uint64_t total = 0;
        for (int y = 0; y < n; ++y) {
            vector<int> path;  // edges from y up to the root: e_k, ..., e_0
            for (int v = y; v != 0; v = par[v]) path.push_back(pe[v]);
            uint64_t x = a[y];
            for (int e : path) x = (b[e] * x + c[e]) % MOD;  // innermost (deepest) function first
            total = (total + x) % MOD;
        }
        cout << total << '\n';
    }
}
