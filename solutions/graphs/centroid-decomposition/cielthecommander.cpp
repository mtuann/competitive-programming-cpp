// Problem: Ciel the Commander
// Judge: Codeforces
// Source URL: https://codeforces.com/problemset/problem/321/C
// Topic: centroid decomposition (the centroid tree itself)
// Idea: give every vertex the letter of its level in the centroid tree ('A' for the first centroid). Two vertices
// of the same level lie in different components of that level, and the centroid that separated them has a smaller
// level (a higher rank) and lies on the path between them. Levels are at most floor(log2 n) = 16 for n <= 10^5,
// so 17 letters suffice and "Impossible!" is never printed.
// Complexity: O(n log n). Vertices 1..n, read directly.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/centroid-decomposition/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/centroid-decomposition/cielthecommander/

#include <iostream>
#include <utility>
#include <vector>

using namespace std;

// ---- templates/graphs/centroid-decomposition.cpp (unchanged) ----
struct CentroidDecomposition {
    int n;
    vector<vector<int>> adj;
    vector<char> removed;
    vector<int> sz, from, d, order;  // per component: subtree size, BFS parent, distance, BFS order
    vector<int> level, cpar;
    vector<vector<int>> anc, dist;

    explicit CentroidDecomposition(const vector<vector<int>>& g)
        : n(static_cast<int>(g.size()) - 1), adj(g), removed(n + 1, 0), sz(n + 1), from(n + 1), d(n + 1),
          level(n + 1, -1), cpar(n + 1, 0), anc(n + 1), dist(n + 1) {
        vector<pair<int, int>> todo = {{1, 0}};  // (a vertex of the component, its parent centroid)
        while (!todo.empty()) {
            auto [entry, p] = todo.back();
            todo.pop_back();
            int c = find_centroid(entry);
            cpar[c] = p;
            level[c] = p ? level[p] + 1 : 0;
            bfs(c);  // c's whole component, with distances from c
            for (int v : order) anc[v].push_back(c), dist[v].push_back(d[v]);
            removed[c] = 1;
            for (int v : adj[c])
                if (!removed[v]) todo.push_back({v, c});
        }
    }

    // BFS over the component of s (removed vertices are walls): order, from[v] and d[v] = distance from s.
    void bfs(int s) {
        order.assign(1, s);
        from[s] = 0;
        d[s] = 0;
        for (int i = 0; i < static_cast<int>(order.size()); ++i) {
            int u = order[i];
            for (int v : adj[u])
                if (v != from[u] && !removed[v]) {
                    from[v] = u;
                    d[v] = d[u] + 1;
                    order.push_back(v);
                }
        }
    }

    int find_centroid(int entry) {
        bfs(entry);
        for (int v : order) sz[v] = 1;
        for (int i = static_cast<int>(order.size()) - 1; i > 0; --i) sz[from[order[i]]] += sz[order[i]];
        int total = static_cast<int>(order.size()), c = entry;
        while (true) {  // walk into the piece that holds more than half
            int next = 0;
            for (int v : adj[c])
                if (v != from[c] && !removed[v] && 2 * sz[v] > total) next = v;
            if (next == 0) return c;
            c = next;
        }
    }
};
// ---- end of template ----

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
    CentroidDecomposition cd(adj);
    for (int v = 1; v <= n; ++v) cout << char('A' + cd.level[v]) << (v == n ? '\n' : ' ');
    return 0;
}
