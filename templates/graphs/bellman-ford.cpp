// Template: Bellman-Ford
// Signal: single-source shortest paths with negative edges; find every vertex a reachable negative cycle drags to -infinity.
// Assumes: vertices 1..n, an edge list {from, to, weight} read directly (1-based); O(n * m) fits the limits.
// Exposes: bellman_ford(n, edges, source) -> {dist, parent, has_negative_cycle}; dist = INF: unreachable,
//          dist = NEG_INF: a negative cycle reachable from the source can make it as small as you like.
// Complexity: O(n * m) time, O(n + m) memory.
// Main trap: a negative cycle matters only when the source reaches it (and, for one target, when it reaches the target);
//            one more improving pass proves that a cycle exists, not which vertices it spoils.
// Demo input: n m s, then m directed edges "a b w" (1 <= a, b <= n, w may be negative).
// Demo output: dist[1..n] (INF / -INF), parent[1..n] (0 = none), then 1 if the source reaches a negative cycle, else 0.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/shortest-paths/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/shortest-paths/highscore/

#include <iostream>
#include <limits>
#include <vector>

using namespace std;

const long long INF = numeric_limits<long long>::max() / 4;
const long long NEG_INF = -INF;

struct Edge {
    int from;
    int to;
    long long weight;
};

struct BellmanFordResult {
    vector<long long> dist;
    vector<int> parent;
    bool has_negative_cycle;
};

BellmanFordResult bellman_ford(int n, const vector<Edge> &edges, int source) {
    vector<long long> dist(n + 1, INF);
    vector<int> parent(n + 1, 0);
    dist[source] = 0;
    for (int round = 1; round <= n - 1; ++round) {  // after round k: every walk with <= k edges is counted
        bool changed = false;
        for (const Edge &e : edges) {
            if (dist[e.from] == INF) continue;
            long long candidate = dist[e.from] + e.weight;
            if (candidate < dist[e.to]) {
                dist[e.to] = candidate;
                parent[e.to] = e.from;
                changed = true;
            }
        }
        if (!changed) break;  // nothing moved: every distance is final
    }

    // An edge that still improves lies on, or after, a reachable negative cycle: its end is -infinity,
    // and so is everything reachable from there. n more passes spread the mark along any path.
    bool has_negative_cycle = false;
    for (int round = 1; round <= n; ++round) {
        bool changed = false;
        for (const Edge &e : edges) {
            if (dist[e.from] == INF || dist[e.to] == NEG_INF) continue;
            if (dist[e.from] == NEG_INF || dist[e.from] + e.weight < dist[e.to]) {
                dist[e.to] = NEG_INF;
                has_negative_cycle = true;
                changed = true;
            }
        }
        if (!changed) break;
    }
    return {dist, parent, has_negative_cycle};
}

int main() {
    int n, m, s;
    cin >> n >> m >> s;
    vector<Edge> edges(m);
    for (Edge &e : edges) cin >> e.from >> e.to >> e.weight;
    BellmanFordResult r = bellman_ford(n, edges, s);
    for (int v = 1; v <= n; ++v) {
        if (r.dist[v] == INF) cout << "INF";
        else if (r.dist[v] == NEG_INF) cout << "-INF";
        else cout << r.dist[v];
        cout << (v < n ? ' ' : '\n');
    }
    for (int v = 1; v <= n; ++v) cout << r.parent[v] << (v < n ? ' ' : '\n');
    cout << r.has_negative_cycle << '\n';
    return 0;
}
