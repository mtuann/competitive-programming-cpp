// Brute force for Saveit (IOI 2010): no encoding at all. Read the graph and print the BFS distance from every
// hub 0..H-1 to every city, one line per hub: the table decode() must report through hops().
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, p, h;
    if (!(cin >> n >> p >> h)) return 0;
    vector<vector<int>> adj(n);
    for (int i = 0; i < p; ++i) {
        int a, b;
        cin >> a >> b;
        adj[a].push_back(b), adj[b].push_back(a);
    }
    for (int s = 0; s < h; ++s) {
        vector<int> d(n, -1), q = {s};
        d[s] = 0;
        for (size_t i = 0; i < q.size(); ++i)
            for (int v : adj[q[i]])
                if (d[v] < 0) d[v] = d[q[i]] + 1, q.push_back(v);
        for (int c = 0; c < n; ++c) cout << d[c] << (c + 1 < n ? ' ' : '\n');
    }
}
