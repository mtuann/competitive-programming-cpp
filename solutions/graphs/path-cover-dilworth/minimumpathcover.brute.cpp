// Brute force for Luogu P2764 Minimum Path Cover: give every vertex u = 1..n a successor (one of its out-edges, or
// none) so that no vertex is entered twice; keep the choice with the most edges. In a DAG any such choice is a
// set of vertex-disjoint paths, and paths = n - edges. O(prod (outdeg + 1)); fine for n <= 8.
#include <iostream>
#include <vector>
using namespace std;

int n, m, bestEdges = -1;
vector<vector<int>> adj;
vector<int> nxt, prv, bestNxt;

void go(int u, int edges) {
    if (u > n) {
        if (edges > bestEdges) bestEdges = edges, bestNxt = nxt;
        return;
    }
    go(u + 1, edges);
    for (int v : adj[u]) {
        if (prv[v]) continue;
        prv[v] = u, nxt[u] = v;
        go(u + 1, edges + 1);
        prv[v] = 0, nxt[u] = 0;
    }
}

int main() {
    cin >> n >> m;
    adj.assign(n + 1, {});
    for (int i = 0; i < m; ++i) {
        int u, v;
        cin >> u >> v;
        adj[u].push_back(v);
    }
    nxt.assign(n + 1, 0), prv.assign(n + 1, 0);
    go(1, 0);
    vector<int> in(n + 1, 0);
    for (int u = 1; u <= n; ++u)
        if (bestNxt[u]) in[bestNxt[u]] = 1;
    for (int s = 1; s <= n; ++s) {
        if (in[s]) continue;
        for (int v = s; v; v = bestNxt[v]) cout << v << (bestNxt[v] ? ' ' : '\n');
    }
    cout << n - bestEdges << '\n';
    return 0;
}
