// Problem: School Dance
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1696
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/matching/schooldance/
// Topic: maximum bipartite matching (Hopcroft-Karp), printing the pairs -- variant of the Kuhn solution
// Idea: boys are the left side 1..n, girls the right side 1..m, every potential pair an edge, read directly.
// Hopcroft-Karp augments along a maximal set of shortest augmenting paths per phase: one BFS builds the layers
// from all free boys, one DFS pass follows only edges to the next layer. O(k * sqrt(n + m)) time; the struct is
// templates/graphs/hopcroft-karp.cpp unchanged. Any maximum matching is accepted.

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
        while (bfs())
            for (int u = 1; u <= nl; ++u)
                if (match_l[u] == 0 && dfs(u)) ++size;
        return size;
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, m, k;
    cin >> n >> m >> k;
    HopcroftKarp hk(n, m);
    for (int i = 0; i < k; ++i) {
        int a, b;
        cin >> a >> b;
        hk.add_edge(a, b);
    }

    cout << hk.max_matching() << '\n';
    for (int u = 1; u <= n; ++u)
        if (hk.match_l[u]) cout << u << ' ' << hk.match_l[u] << '\n';
    return 0;
}
