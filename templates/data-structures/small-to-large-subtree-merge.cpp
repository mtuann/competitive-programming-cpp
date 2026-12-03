// Template: small-to-large merging of subtree sets ("DSU on tree", merge version), no recursion
// Signal: every vertex needs one answer about its whole subtree (distinct values, a frequency map, a mergeable set),
//         and building each subtree's set from scratch is O(n^2).
// Assumes: vertices 1..n, adj of size n + 1 (index 0 unused), the graph is a tree rooted at `root`; color[1..n].
// Exposes: subtree_distinct(adj, color, root) returns ans[1..n] = number of distinct colors in the subtree of v.
//          Every vertex owns a std::set; a parent keeps the LARGEST set (swap is O(1)) and pours the smaller ones in.
// Complexity: every value is moved O(log n) times, each move is a set insert: O(n log^2 n) time, O(n) memory.
// Main trap: pouring the big set into the small one (O(n^2) on a path), or copying a set instead of swapping it.
// Demo input: n, color[1..n], then n - 1 edges (rooted at 1).   Demo output: ans[1..n].
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/dsu-on-tree/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/dsu-on-tree/distinctcolors/

#include <iostream>
#include <set>
#include <vector>

using namespace std;

vector<int> subtree_distinct(const vector<vector<int>>& adj, const vector<int>& color, int root) {
    int n = (int)adj.size() - 1;
    vector<int> parent(n + 1, 0), order = {root};  // BFS order: parents before children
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
    return ans;
}

int main() {
    int n;
    if (!(cin >> n)) return 0;
    vector<int> color(n + 1);
    for (int v = 1; v <= n; ++v) cin >> color[v];
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < n - 1; ++i) {
        int a, b;
        cin >> a >> b;
        adj[a].push_back(b);
        adj[b].push_back(a);
    }
    vector<int> ans = subtree_distinct(adj, color, 1);
    for (int v = 1; v <= n; ++v) cout << ans[v] << (v == n ? '\n' : ' ');
    return 0;
}
