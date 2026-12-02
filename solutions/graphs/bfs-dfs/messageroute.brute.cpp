// Brute force for CSES 1667 Message Route: Bellman-Ford-style relaxation with every edge costing 1.
// Repeat "dist[b] = min(dist[b], dist[a] + 1)" over all edges until nothing changes (at most n rounds,
// O(n * m)), then walk back from n through any neighbour whose distance is one less.
// Different method from the solution (no queue, no first-discovery argument).
#include <iostream>
#include <utility>
#include <vector>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<pair<int, int>> e(m);
    vector<vector<int>> adj(n + 1);
    for (auto &[a, b] : e) {
        cin >> a >> b;
        adj[a].push_back(b);
        adj[b].push_back(a);
    }
    const int INF = 1 << 29;
    vector<int> d(n + 1, INF);
    d[1] = 0;
    for (bool changed = true; changed;) {
        changed = false;
        for (auto [a, b] : e) {
            if (d[a] + 1 < d[b]) d[b] = d[a] + 1, changed = true;
            if (d[b] + 1 < d[a]) d[a] = d[b] + 1, changed = true;
        }
    }
    if (d[n] == INF) {
        cout << "IMPOSSIBLE\n";
        return 0;
    }
    vector<int> path = {n};
    while (path.back() != 1) {
        int v = path.back();
        for (int u : adj[v])
            if (d[u] == d[v] - 1) {
                path.push_back(u);
                break;
            }
    }
    cout << path.size() << '\n';
    for (int i = (int)path.size() - 1; i >= 0; --i) cout << path[i] << (i ? ' ' : '\n');
    return 0;
}
