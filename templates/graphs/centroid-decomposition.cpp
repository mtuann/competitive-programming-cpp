// Template: centroid decomposition, iterative (no recursion)
// Signal: a static tree where every vertex / query only needs its O(log n) centroid ancestors, or where all
//         paths split into "through this centroid" and "inside one remaining piece".
// Assumes: vertices 1..n (index 0 unused), adj has size n + 1 and is an undirected adjacency list of a tree,
//          read directly from a 1-based input. The decomposition starts from vertex 1.
// Exposes: CentroidDecomposition cd(adj);
//          cd.level[v]  = depth of v in the centroid tree (0 for the first centroid);
//          cd.cpar[v]   = parent of v in the centroid tree (0 for the first centroid);
//          cd.anc[v][i] = the centroid ancestor of v at level i (i = 0 .. level[v]; anc[v].back() = v),
//          cd.dist[v][i] = the tree distance from v to anc[v][i] (in the original tree).
// Complexity: O(n log n) time and memory: every vertex lies in at most floor(log2 n) + 1 components.
// Main trap: the centroid tree is not the original tree (cpar is not a tree parent); re-root the size count in
//            every component (sizes from an earlier component are stale); skip removed vertices everywhere.
// Demo input: n, then n - 1 edges "a b". Demo output: level and centroid parent of every vertex, then the
//             centroid ancestors of vertex n with their distances.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/centroid-decomposition/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/centroid-decomposition/cielthecommander/

#include <iostream>
#include <utility>
#include <vector>

using namespace std;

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

int main() {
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
    for (int v = 1; v <= n; ++v) cout << v << ": level " << cd.level[v] << ", centroid parent " << cd.cpar[v] << '\n';
    for (int i = 0; i <= cd.level[n]; ++i) cout << "(" << cd.anc[n][i] << ", " << cd.dist[n][i] << ") ";
    cout << '\n';
    return 0;
}
