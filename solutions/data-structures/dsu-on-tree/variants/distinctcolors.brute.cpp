// Brute force for CSES 1139 Distinct Colors: root the tree at 1, then for every vertex u walk up from every vertex x
// to see whether u is an ancestor of x (or x itself), and count the distinct colors found. O(n^2 * depth).
#include <iostream>
#include <set>
#include <vector>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> color(n + 1);
    for (int v = 1; v <= n; ++v) cin >> color[v];
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < n - 1; ++i) {
        int a, b;
        cin >> a >> b;
        adj[a].push_back(b), adj[b].push_back(a);
    }
    vector<int> parent(n + 1, 0), stack = {1}, seen(n + 1, 0);
    seen[1] = 1;
    while (!stack.empty()) {
        int u = stack.back();
        stack.pop_back();
        for (int v : adj[u])
            if (!seen[v]) seen[v] = 1, parent[v] = u, stack.push_back(v);
    }
    for (int u = 1; u <= n; ++u) {
        set<int> colors;
        for (int x = 1; x <= n; ++x) {
            int y = x;
            while (y != 0 && y != u) y = parent[y];
            if (y == u) colors.insert(color[x]);
        }
        cout << colors.size() << (u == n ? '\n' : ' ');
    }
    return 0;
}
