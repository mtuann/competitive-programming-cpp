// Template: minimum vertex-disjoint path cover of a DAG = n - maximum matching (Kuhn's augmenting paths)
// Signal: "fewest paths / chains / workers / paratroopers so that every vertex is on exactly one path" in a DAG.
// Assumes: a DAG on vertices 1..n (index 0 unused); adj has size n + 1 and adj[u] lists v for each edge u -> v,
//          read directly from a 1-based input (parallel edges are harmless; no self-loops, no cycles).
// Exposes: PathCover min_path_cover(adj) with nxt[u] (next vertex on u's path, 0 = u ends a path), prv[v]
//          (previous vertex, 0 = v starts a path) and paths (each from its first to its last vertex).
//          paths.size() == n - (number of matched edges) and is the minimum.
// Complexity: O(n * (n + m)) time (n Kuhn searches, each reads every edge at most once); O(n + m) memory;
//             recursion depth <= n (an augmenting path visits each vertex at most once).
// Main trap: n - matching counts VERTEX-DISJOINT paths. If paths may share vertices, run it on the transitive
//            closure instead (dilworth.cpp); without the closure the answer is too large.
// Demo input: n m, then m edges "u v". Demo output: the number of paths, then one path per line.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/path-cover-dilworth/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/path-cover-dilworth/minimumpathcover/

#include <iostream>
#include <vector>

using namespace std;

struct PathCover {
    vector<int> nxt, prv;        // the chosen edges u -> nxt[u]; prv[v] is the inverse (0 = none)
    vector<vector<int>> paths;   // the cover, each path in edge order
};

// Kuhn: give the left copy of u an edge u -> v whose right copy is free, re-routing earlier choices if needed.
bool augment(int u, const vector<vector<int>>& adj, vector<int>& nxt, vector<int>& prv, vector<int>& seen, int stamp) {
    for (int v : adj[u]) {
        if (seen[v] == stamp) continue;  // right copy of v already tried in this search
        seen[v] = stamp;
        if (prv[v] == 0 || augment(prv[v], adj, nxt, prv, seen, stamp)) {
            nxt[u] = v;
            prv[v] = u;
            return true;
        }
    }
    return false;
}

PathCover min_path_cover(const vector<vector<int>>& adj) {
    int n = static_cast<int>(adj.size()) - 1;  // vertices 1..n
    PathCover r;
    r.nxt.assign(n + 1, 0);
    r.prv.assign(n + 1, 0);
    vector<int> seen(n + 1, 0);
    for (int u = 1; u <= n; ++u) augment(u, adj, r.nxt, r.prv, seen, u);  // stamp u: a fresh search

    for (int s = 1; s <= n; ++s) {
        if (r.prv[s] != 0) continue;  // s is not the first vertex of its path
        vector<int> path;
        for (int v = s; v != 0; v = r.nxt[v]) path.push_back(v);
        r.paths.push_back(path);
    }
    return r;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    if (!(cin >> n >> m)) return 0;
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < m; ++i) {
        int u, v;
        cin >> u >> v;
        adj[u].push_back(v);
    }
    PathCover r = min_path_cover(adj);
    cout << r.paths.size() << '\n';
    for (const auto& p : r.paths) {
        for (size_t i = 0; i < p.size(); ++i) cout << p[i] << (i + 1 < p.size() ? ' ' : '\n');
    }
    return 0;
}
