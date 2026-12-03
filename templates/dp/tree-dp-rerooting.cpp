// Template: tree DP rerooting (sum of distances from every vertex), two passes, no recursion
// Signal: the same tree question must be answered for every vertex as the root.
// State: sub_size[u], sub_dist[u] = sum of distances from u to the vertices of its subtree (root 1 view);
//   all_dist[u] = sum of distances from u to every vertex (u as the root).
// Assumes: vertices 1..n (vertex 0 unused, parent[root] = 0), undirected tree edges added with add_edge(u, v)
//   straight from a 1-based input; unit edge lengths. The reroot step is exactly
//   all_dist[v] = all_dist[u] - sub_size[v] + (n - sub_size[v]) for a child v of u.
// Exposes: TreeDistanceRerooting with add_edge(u, v), solve(root), and all_dist.
// Complexity: O(n) time and memory; iterative DFS order, so a path of 2 * 10^5 vertices is fine.
// Main trap: treating this sum-of-distances skeleton as a generic rerooting framework; other merges need
//   "everything except this child" (prefix / suffix over the children).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/dp/tree-dp/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/dp/tree-dp/treedistances2/

#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

struct TreeDistanceRerooting {
    int n;
    vector<vector<int>> g;
    vector<int> parent;
    vector<int> order;
    vector<int> sub_size;
    vector<long long> sub_dist;
    vector<long long> all_dist;

    explicit TreeDistanceRerooting(int n)
        : n(n),
          g(n + 1),
          parent(n + 1, 0),
          sub_size(n + 1, 1),
          sub_dist(n + 1, 0),
          all_dist(n + 1, 0) {}

    void add_edge(int u, int v) {
        g[u].push_back(v);
        g[v].push_back(u);
    }

    void solve(int root = 1) {
        order.clear();
        order.reserve(n);
        vector<int> stack = {root};
        parent[root] = 0;

        while (!stack.empty()) {
            int u = stack.back();
            stack.pop_back();
            order.push_back(u);
            for (int v : g[u]) {
                if (v == parent[u]) {
                    continue;
                }
                parent[v] = u;
                stack.push_back(v);
            }
        }

        fill(sub_size.begin(), sub_size.end(), 1);
        fill(sub_dist.begin(), sub_dist.end(), 0);
        fill(all_dist.begin(), all_dist.end(), 0);

        for (int idx = n - 1; idx >= 0; --idx) {
            int u = order[idx];
            for (int v : g[u]) {
                if (v == parent[u]) {
                    continue;
                }
                sub_size[u] += sub_size[v];
                sub_dist[u] += sub_dist[v] + sub_size[v];
            }
        }

        all_dist[root] = sub_dist[root];
        for (int u : order) {
            for (int v : g[u]) {
                if (v == parent[u]) {
                    continue;
                }
                all_dist[v] = all_dist[u] - sub_size[v] + (n - sub_size[v]);
            }
        }
    }
};

int main() {
    int n = 5;
    TreeDistanceRerooting solver(n);
    solver.add_edge(1, 2);
    solver.add_edge(1, 3);
    solver.add_edge(3, 4);
    solver.add_edge(3, 5);
    solver.solve(1);

    for (int v = 1; v <= n; ++v) {
        cout << solver.all_dist[v] << (v == n ? '\n' : ' ');  // 6 9 5 8 8
    }
    return 0;
}
