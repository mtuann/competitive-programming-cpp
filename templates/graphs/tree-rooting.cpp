// Template: root a tree (parent, depth, BFS order, subtree sizes), iteratively
// Signal: an unrooted tree (n vertices, n - 1 edges) and questions about parents, depths, subtrees.
// Assumes: vertices 1..n (vertex 0 unused), adj has size n + 1 and is an undirected adjacency list of a tree
//          (connected, n - 1 edges), read directly from a 1-based input.
// Exposes: parent[v] (0 for the root: no vertex 0), depth[v], order (BFS order: every parent before its children),
//          sub[v] = number of vertices in the subtree of v (v included).
// Complexity: O(n) time and memory; no recursion, so a path of 10^6 vertices is fine.
// Main trap: adding sub[v] into sub[parent[v]] in an order where a child may come after its parent
//            (for example by vertex id); the reverse BFS order always has children first.
// Demo input: n, then n - 1 edges "a b" (vertices 1..n), then the root.
// Demo output: three lines: parent, depth, sub for v = 1..n.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/trees/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/trees/subordinates/

#include <iostream>
#include <vector>

using namespace std;

struct RootedTree {
    vector<int> parent, depth, order, sub;
};

RootedTree root_tree(const vector<vector<int>>& adj, int root) {
    int n = static_cast<int>(adj.size()) - 1;  // vertices 1..n
    RootedTree t;
    t.parent.assign(n + 1, 0);  // 0 = no parent; 0 is never a neighbour, so the root skips nothing
    t.depth.assign(n + 1, 0);
    t.sub.assign(n + 1, 1);
    t.order.reserve(n);
    t.order.push_back(root);
    for (int i = 0; i < static_cast<int>(t.order.size()); ++i) {
        int u = t.order[i];
        for (int v : adj[u]) {
            if (v == t.parent[u]) continue;  // the edge back up: the only visited neighbour
            t.parent[v] = u;
            t.depth[v] = t.depth[u] + 1;
            t.order.push_back(v);
        }
    }
    for (int i = n - 1; i > 0; --i) {  // children before parents
        int v = t.order[i];
        t.sub[t.parent[v]] += t.sub[v];
    }
    return t;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < n - 1; ++i) {
        int a, b;
        cin >> a >> b;
        adj[a].push_back(b);
        adj[b].push_back(a);
    }
    int root;
    cin >> root;
    RootedTree t = root_tree(adj, root);
    for (int v = 1; v <= n; ++v) cout << t.parent[v] << (v < n ? ' ' : '\n');
    for (int v = 1; v <= n; ++v) cout << t.depth[v] << (v < n ? ' ' : '\n');
    for (int v = 1; v <= n; ++v) cout << t.sub[v] << (v < n ? ' ' : '\n');
    return 0;
}
