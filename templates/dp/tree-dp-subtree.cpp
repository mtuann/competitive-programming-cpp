// Template: tree DP over rooted subtrees, children before parents (two states per vertex).
// Signal: the input is a tree; the answer for a subtree can be built from small summaries of the
//   children's subtrees, because a child's subtree touches the rest of the tree only through one edge.
// State: skip[u] = largest matching inside the subtree of u with u not matched to a child,
//        take[u] = largest matching inside the subtree of u with u matched to exactly one child
//        (0 when u has no child: the empty matching, already counted by skip[u]).
// Exposes: bfs_order(adj, root, parent) -> order (every parent before its children, parent[root] = 0);
//   tree_matching(adj, root) -> maximum matching, iterative (reverse BFS order), safe on a path of 2 * 10^5;
//   dfs(u, parent) -> the same rhythm written recursively (subtree sizes), the natural form for small heights.
// Assumes: vertices 1..n (vertex 0 unused), adj has size n + 1, undirected adjacency list of a tree
//   (connected, n - 1 edges), read directly from a 1-based input; root 1 unless the statement names one.
// Complexity: O(n) time, O(n) memory; the recursive dfs also needs O(height) stack.
// Main trap: recursion on a path of 2 * 10^5 vertices overflows the default stack (8 MB Linux / macOS,
//   1 MB Windows); the reverse BFS order needs no stack at all.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/dp/tree-dp/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/dp/tree-dp/treematching/

#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

// BFS from root: order[0] = root and every vertex appears after its parent.
vector<int> bfs_order(const vector<vector<int>> &adj, int root, vector<int> &parent) {
    int n = (int)adj.size() - 1;  // vertices 1..n
    parent.assign(n + 1, 0);      // 0 = no parent; 0 is never a neighbour
    vector<int> order = {root};
    for (int i = 0; i < (int)order.size(); ++i) {
        int u = order[i];
        for (int v : adj[u])
            if (v != parent[u]) {
                parent[v] = u;
                order.push_back(v);
            }
    }
    return order;
}

// Maximum matching on a tree: two states per vertex, children finished before their parent.
int tree_matching(const vector<vector<int>> &adj, int root = 1) {
    int n = (int)adj.size() - 1;
    vector<int> parent;
    vector<int> order = bfs_order(adj, root, parent);
    vector<int> skip(n + 1, 0), take(n + 1, 0);
    for (int i = n - 1; i >= 0; --i) {  // reverse BFS order: children before parents
        int u = order[i];
        for (int v : adj[u])
            if (v != parent[u]) skip[u] += max(skip[v], take[v]);  // base: every child free to choose
        for (int v : adj[u])
            if (v != parent[u])  // swap in child v: edge (u, v) used, v contributes skip[v]
                take[u] = max(take[u], skip[u] - max(skip[v], take[v]) + skip[v] + 1);
    }
    return max(skip[root], take[root]);
}

// The recursive form of the same rhythm (subtree sizes). Depth = height of the tree.
vector<vector<int>> g;
vector<int> sub_size;

void dfs(int u, int parent) {
    sub_size[u] = 1;
    for (int v : g[u]) {
        if (v == parent) continue;
        dfs(v, u);
        sub_size[u] += sub_size[v];
    }
}

int main() {
    // The worked example: 8 vertices, root 1.
    int n = 8;
    vector<vector<int>> adj(n + 1);
    int edges[7][2] = {{1, 3}, {1, 5}, {3, 6}, {3, 7}, {5, 2}, {5, 4}, {4, 8}};
    for (auto &e : edges) {
        adj[e[0]].push_back(e[1]);
        adj[e[1]].push_back(e[0]);
    }
    cout << tree_matching(adj, 1) << '\n';  // 3
    g = adj;
    sub_size.assign(n + 1, 0);
    dfs(1, 0);
    cout << sub_size[5] << '\n';  // 4 (vertices 5, 2, 4, 8)
    return 0;
}
