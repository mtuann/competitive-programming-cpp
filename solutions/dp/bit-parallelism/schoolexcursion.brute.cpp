// Brute force for School Excursion: components by BFS on an adjacency list (no DSU), then the plain
// O(components * n) boolean subset-sum DP, one component at a time (no bitset, no grouping, no splitting).
#include <iostream>
#include <string>
#include <vector>

using namespace std;

int main() {
    int n, m;
    if (!(cin >> n >> m)) return 0;
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < m; ++i) {
        int a, b;
        cin >> a >> b;
        adj[a].push_back(b);
        adj[b].push_back(a);
    }
    vector<int> sizes;
    vector<char> seen(n + 1, 0);
    for (int s = 1; s <= n; ++s) {
        if (seen[s]) continue;
        vector<int> queue = {s};
        seen[s] = 1;
        for (size_t h = 0; h < queue.size(); ++h)
            for (int u : adj[queue[h]])
                if (!seen[u]) seen[u] = 1, queue.push_back(u);
        sizes.push_back((int)queue.size());
    }
    vector<char> can(n + 1, 0);
    can[0] = 1;
    for (int c : sizes)
        for (int k = n; k >= c; --k)
            if (can[k - c]) can[k] = 1;
    string out;
    for (int k = 1; k <= n; ++k) out += can[k] ? '1' : '0';
    cout << out << '\n';
    return 0;
}
