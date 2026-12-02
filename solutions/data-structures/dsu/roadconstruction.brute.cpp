// Brute force for CSES 1676 Road Construction: after every road, rebuild the components by BFS
// over all roads so far and count them. O(m * (n + m)): far too slow for the limits, obviously correct.
#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < m; ++i) {
        int a, b;
        cin >> a >> b;
        adj[a].push_back(b);
        adj[b].push_back(a);
        vector<bool> seen(n + 1, false);
        int components = 0, largest = 0;
        for (int s = 1; s <= n; ++s) {
            if (seen[s]) continue;
            ++components;
            vector<int> queue = {s};
            seen[s] = true;
            for (size_t k = 0; k < queue.size(); ++k)
                for (int v : adj[queue[k]])
                    if (!seen[v]) {
                        seen[v] = true;
                        queue.push_back(v);
                    }
            largest = max(largest, (int)queue.size());
        }
        cout << components << ' ' << largest << '\n';
    }
    return 0;
}
