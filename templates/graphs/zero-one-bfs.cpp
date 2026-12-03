// Template: 0-1 BFS
// Signal: shortest paths when every edge weight is 0 or 1 (free moves and paid moves, "minimum number of changes").
// Assumes: vertices 1..n (graph has n + 1 lists, graph[0] unused), edges read directly; every weight is exactly 0 or 1.
// Exposes: zero_one_bfs(graph, source) -> {dist, parent}; dist = INF means unreachable, parent 0 = none.
// Complexity: O(n + m) time, O(n + m) memory (a vertex enters the deque at most once per improvement, at most twice).
// Main trap: a weight 2 breaks the "deque holds two adjacent levels" invariant: this version (it re-pushes on every
//            improvement) still ends right but loses the O(n + m) bound; a version that settles on pop answers wrong.
// Demo input: n m s, then m directed edges "a b w" with w in {0, 1}.
// Demo output: dist[1..n] on one line (-1 = unreachable), parent[1..n] on the next (0 = none).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/shortest-paths/
//   Notebook: https://mtuann.github.io/competitive-programming-cpp/notebook/graph-cheatsheet/

#include <deque>
#include <iostream>
#include <limits>
#include <vector>

using namespace std;

const int INF = numeric_limits<int>::max() / 4;

struct Edge {
    int to;
    int weight;  // 0 or 1
};

struct ZeroOneBFSResult {
    vector<int> dist;
    vector<int> parent;
};

ZeroOneBFSResult zero_one_bfs(const vector<vector<Edge>> &graph, int source) {
    int n = static_cast<int>(graph.size()) - 1;  // vertices 1..n
    vector<int> dist(n + 1, INF), parent(n + 1, 0);
    deque<int> dq;
    dist[source] = 0;
    dq.push_front(source);

    while (!dq.empty()) {
        int u = dq.front();
        dq.pop_front();
        for (const Edge &e : graph[u]) {
            int candidate = dist[u] + e.weight;
            if (candidate >= dist[e.to]) continue;
            dist[e.to] = candidate;
            parent[e.to] = u;
            if (e.weight == 0) dq.push_front(e.to);  // same level as u: front
            else dq.push_back(e.to);                  // next level: back
        }
    }
    return {dist, parent};
}

int main() {
    int n, m, s;
    cin >> n >> m >> s;
    vector<vector<Edge>> graph(n + 1);
    for (int i = 0; i < m; ++i) {
        int a, b, w;
        cin >> a >> b >> w;
        graph[a].push_back({b, w});
    }
    ZeroOneBFSResult r = zero_one_bfs(graph, s);
    for (int v = 1; v <= n; ++v) cout << (r.dist[v] == INF ? -1 : r.dist[v]) << (v < n ? ' ' : '\n');
    for (int v = 1; v <= n; ++v) cout << r.parent[v] << (v < n ? ' ' : '\n');
    return 0;
}
