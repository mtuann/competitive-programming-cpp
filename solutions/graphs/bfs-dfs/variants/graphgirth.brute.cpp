// Brute force for CSES 1707 Graph Girth: a shortest cycle through the edge a - b is the edge plus a shortest
// a-b path that avoids it. Delete each edge in turn and BFS from a to b: O(m (n + m)). A different method from
// the solution (no "all starts" argument); only for the small and edge tests.
#include <algorithm>
#include <iostream>
#include <utility>
#include <vector>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<pair<int, int>> e(m);
    for (auto &[a, b] : e) cin >> a >> b;
    int best = -1;
    for (int skip = 0; skip < m; ++skip) {
        vector<vector<int>> adj(n + 1);
        for (int i = 0; i < m; ++i)
            if (i != skip) adj[e[i].first].push_back(e[i].second), adj[e[i].second].push_back(e[i].first);
        auto [a, b] = e[skip];
        vector<int> dist(n + 1, -1), q{a};
        dist[a] = 0;
        for (size_t h = 0; h < q.size(); ++h)
            for (int w : adj[q[h]])
                if (dist[w] == -1) dist[w] = dist[q[h]] + 1, q.push_back(w);
        if (dist[b] != -1 && (best == -1 || dist[b] + 1 < best)) best = dist[b] + 1;
    }
    cout << best << '\n';
}
