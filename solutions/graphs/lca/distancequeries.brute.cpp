// Brute force for CSES 1135 Distance Queries: one BFS from a per query, read the distance of b.
// O(n) per query; fine for small tests.
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, q;
    cin >> n >> q;
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < n - 1; ++i) {
        int a, b;
        cin >> a >> b;
        adj[a].push_back(b);
        adj[b].push_back(a);
    }
    while (q--) {
        int a, b;
        cin >> a >> b;
        vector<int> dist(n + 1, -1), order = {a};
        dist[a] = 0;
        for (int i = 0; i < (int)order.size(); ++i)
            for (int v : adj[order[i]])
                if (dist[v] < 0) dist[v] = dist[order[i]] + 1, order.push_back(v);
        cout << dist[b] << '\n';
    }
    return 0;
}
