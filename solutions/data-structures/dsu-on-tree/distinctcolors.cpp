// Problem: Distinct Colors
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1139/
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/dsu-on-tree/
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/dsu-on-tree/distinctcolors/
// Idea: small-to-large merging (templates/data-structures/small-to-large-subtree-merge.cpp). Every vertex owns a
// std::set of the colors in its subtree; children are finished before their parent (reverse BFS order, no recursion),
// the parent keeps the largest set and pours the smaller ones in. The answer of v is the size of its set.
// Vertices 1..n are read directly. O(n log^2 n) for n <= 2 * 10^5.

#include <iostream>
#include <set>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<int> color(n + 1);
    for (int v = 1; v <= n; ++v) cin >> color[v];
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < n - 1; ++i) {
        int a, b;
        cin >> a >> b;
        adj[a].push_back(b);
        adj[b].push_back(a);
    }

    vector<int> parent(n + 1, 0), order = {1};  // BFS order from the root 1
    for (int i = 0; i < (int)order.size(); ++i) {
        int u = order[i];
        for (int v : adj[u])
            if (v != parent[u]) parent[v] = u, order.push_back(v);
    }
    vector<set<int>> bag(n + 1);
    vector<int> ans(n + 1, 0);
    for (int i = n - 1; i >= 0; --i) {  // children before parents
        int u = order[i];
        bag[u].insert(color[u]);
        for (int v : adj[u]) {
            if (v == parent[u]) continue;
            if (bag[u].size() < bag[v].size()) swap(bag[u], bag[v]);  // u keeps the larger set
            for (int c : bag[v]) bag[u].insert(c);                     // pour the smaller one in
            set<int>().swap(bag[v]);                                   // and free it
        }
        ans[u] = (int)bag[u].size();
    }
    for (int v = 1; v <= n; ++v) cout << ans[v] << (v == n ? '\n' : ' ');
    return 0;
}
