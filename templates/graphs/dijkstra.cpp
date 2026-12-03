// Template: Dijkstra
// Signal: single-source shortest paths when every edge weight is >= 0.
// Assumes: vertices 1..n (graph has n + 1 lists, graph[0] unused), so a judge's 1-based edges are read directly;
//          every weight >= 0; dist = INF means unreachable, parent 0 = none.
// Exposes: dijkstra(graph, source) -> {dist, parent}: binary heap with lazy deletion (stale entries skipped).
// Complexity: O((n + m) log m) time, O(n + m) memory (the heap holds at most m + 1 entries).
// Main trap: one negative edge breaks the "popped = final" proof; drop the stale check and a hub vertex is rescanned
//            once per stale entry.
// Demo input: n m s, then m directed edges "a b w" (1 <= a, b <= n, 0 <= w).
// Demo output: dist[1..n] on one line (-1 = unreachable), parent[1..n] on the next (0 = source or unreachable).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/shortest-paths/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/shortest-paths/shortestroutesi/

#include <functional>
#include <iostream>
#include <limits>
#include <queue>
#include <utility>
#include <vector>

using namespace std;

const long long INF = numeric_limits<long long>::max() / 4;

struct Edge {
    int to;
    long long weight;
};

struct DijkstraResult {
    vector<long long> dist;
    vector<int> parent;
};

DijkstraResult dijkstra(const vector<vector<Edge>> &graph, int source) {
    int n = static_cast<int>(graph.size()) - 1;  // vertices 1..n
    vector<long long> dist(n + 1, INF);
    vector<int> parent(n + 1, 0);
    priority_queue<pair<long long, int>, vector<pair<long long, int>>, greater<pair<long long, int>>> pq;
    dist[source] = 0;
    pq.push({0, source});

    while (!pq.empty()) {
        long long current_dist = pq.top().first;
        int u = pq.top().second;
        pq.pop();
        if (current_dist != dist[u]) {
            continue;  // stale entry: u was improved after this pair was pushed
        }
        for (const Edge &e : graph[u]) {
            long long candidate = current_dist + e.weight;
            if (candidate < dist[e.to]) {
                dist[e.to] = candidate;
                parent[e.to] = u;
                pq.push({dist[e.to], e.to});
            }
        }
    }
    return {dist, parent};
}

int main() {
    int n, m, s;
    cin >> n >> m >> s;
    vector<vector<Edge>> graph(n + 1);  // graph[0] stays empty
    for (int i = 0; i < m; ++i) {
        int a, b;
        long long w;
        cin >> a >> b >> w;
        graph[a].push_back({b, w});
    }
    DijkstraResult r = dijkstra(graph, s);
    for (int v = 1; v <= n; ++v) cout << (r.dist[v] == INF ? -1 : r.dist[v]) << (v < n ? ' ' : '\n');
    for (int v = 1; v <= n; ++v) cout << r.parent[v] << (v < n ? ' ' : '\n');
    return 0;
}
