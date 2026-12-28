// Template: Hopcroft-Karp maximum bipartite matching (shortest augmenting paths in phases)
// Signal: bipartite matching with 10^4..10^5 vertices and up to a few 10^5 edges, where Kuhn's O(V * E) may be too slow.
// Assumes: left vertices 1..nl, right vertices 1..nr (two separate numberings); add_edge(u, v) joins left u to right v,
//          read directly from a 1-based input; 0 = unmatched, and index 0 of dist doubles as "NIL" (a free right vertex).
// Exposes: HopcroftKarp hk(nl, nr); hk.add_edge(u, v); hk.max_matching() -> size; match_l[u], match_r[v] (0 = none).
//          max_matching() may be called again after more add_edge calls: it goes on from the pairs and returns the full size.
// Complexity: O(m * sqrt(nl + nr)) time: O(sqrt(V)) phases, each one BFS and one DFS pass in O(nl + nr + m);
//             O(nl + nr + m) memory; recursion depth <= nl + 1.
// Main trap: the BFS must stop at the layer of the first free right vertex (dist[0]), and a failed vertex must be
//            removed for the rest of the phase (dist[u] = INF); without either, a phase is no longer linear.
// Demo input: nl nr m, then m edges "u v". Demo output: the size, then the matched pairs "u v".
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/matching/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/matching/schooldance/

#include <iostream>
#include <queue>
#include <vector>

using namespace std;

struct HopcroftKarp {
    static const int INF = 1 << 30;
    int nl, nr;
    vector<vector<int>> adj;
    vector<int> match_l, match_r, dist;  // dist[0] = length of a shortest augmenting path (NIL)

    HopcroftKarp(int nl, int nr) : nl(nl), nr(nr), adj(nl + 1), match_l(nl + 1, 0), match_r(nr + 1, 0), dist(nl + 1) {}

    void add_edge(int u, int v) { adj[u].push_back(v); }

    // Layers from all free left vertices; true when some free right vertex is reachable.
    bool bfs() {
        queue<int> q;
        for (int u = 1; u <= nl; ++u) {
            if (match_l[u] == 0) dist[u] = 0, q.push(u);
            else dist[u] = INF;
        }
        dist[0] = INF;
        while (!q.empty()) {
            int u = q.front();
            q.pop();
            if (dist[u] >= dist[0]) continue;  // beyond the shortest augmenting length
            for (int v : adj[u]) {
                int w = match_r[v];  // 0 when v is free: then dist[0] gets the length
                if (dist[w] == INF) {
                    dist[w] = dist[u] + 1;
                    if (w) q.push(w);
                }
            }
        }
        return dist[0] != INF;
    }

    // Follows only edges to the next layer; a dead end leaves the phase.
    bool dfs(int u) {
        if (u == 0) return true;
        for (int v : adj[u]) {
            int w = match_r[v];
            if (dist[w] == dist[u] + 1 && dfs(w)) {
                match_l[u] = v;
                match_r[v] = u;
                return true;
            }
        }
        dist[u] = INF;
        return false;
    }

    int max_matching() {
        int size = 0;
        for (int u = 1; u <= nl; ++u) size += match_l[u] != 0;  // pairs of an earlier call
        while (bfs())
            for (int u = 1; u <= nl; ++u)
                if (match_l[u] == 0 && dfs(u)) ++size;
        return size;
    }
};

int main() {
    int nl, nr, m;
    if (!(cin >> nl >> nr >> m)) return 0;
    HopcroftKarp hk(nl, nr);
    for (int i = 0; i < m; ++i) {
        int u, v;
        cin >> u >> v;
        hk.add_edge(u, v);
    }
    cout << hk.max_matching() << '\n';
    for (int u = 1; u <= nl; ++u)
        if (hk.match_l[u]) cout << u << ' ' << hk.match_l[u] << '\n';
    return 0;
}
