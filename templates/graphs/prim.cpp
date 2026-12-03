// Template: Prim MST (binary heap, and the O(n^2) version for dense graphs)
// Signal: minimum spanning tree when the graph is stored as adjacency lists, or is complete / dense (points).
// Assumes: vertices 1..n (graph has n + 1 lists, graph[0] unused), undirected edges stored in both lists;
//          any weights (negative too); parent 0 = none (the root, or not reached).
// Exposes: prim(graph, root) -> {total, parent, connected}: key[v] = cheapest edge from the tree to v, lazy heap.
//          prim_dense(n, weight) -> total (or INF if disconnected): weight(u, v) is a function, INF = no edge,
//          so a complete graph on points needs no matrix.
// Complexity: prim O(m log m) time, O(n + m) memory; prim_dense O(n^2) time and O(n) memory plus the weight calls.
// Main trap: key[v] is the weight of ONE edge into the tree, not a distance from the root (that would be Dijkstra).
// Demo input: n m, then m undirected edges "a b w".
// Demo output: the MST weight by prim (or IMPOSSIBLE), then parent[1..n] from root 1, then the weight by prim_dense.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/mst/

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

struct PrimResult {
    long long total;
    vector<int> parent;
    bool connected;
};

PrimResult prim(const vector<vector<Edge>> &graph, int root) {
    int n = static_cast<int>(graph.size()) - 1;  // vertices 1..n
    vector<long long> key(n + 1, INF);
    vector<int> parent(n + 1, 0);
    vector<char> in_tree(n + 1, 0);
    priority_queue<pair<long long, int>, vector<pair<long long, int>>, greater<pair<long long, int>>> pq;
    key[root] = 0;
    pq.push({0, root});
    long long total = 0;
    int taken = 0;
    while (!pq.empty()) {
        auto [k, u] = pq.top();
        pq.pop();
        if (in_tree[u]) continue;  // stale entry: u joined the tree already
        in_tree[u] = 1;
        total += k;
        ++taken;
        for (const Edge &e : graph[u]) {
            if (!in_tree[e.to] && e.weight < key[e.to]) {
                key[e.to] = e.weight;  // the edge itself, not key[u] + weight
                parent[e.to] = u;
                pq.push({key[e.to], e.to});
            }
        }
    }
    return {total, parent, taken == n};
}

template <class Weight>
long long prim_dense(int n, Weight weight) {
    vector<long long> key(n + 1, INF);
    vector<char> in_tree(n + 1, 0);
    key[1] = 0;
    long long total = 0;
    for (int it = 0; it < n; ++it) {
        int u = 0;
        for (int v = 1; v <= n; ++v)
            if (!in_tree[v] && (u == 0 || key[v] < key[u])) u = v;
        if (key[u] == INF) return INF;  // the rest cannot be reached: disconnected
        in_tree[u] = 1;
        total += key[u];
        for (int v = 1; v <= n; ++v) {
            if (in_tree[v]) continue;
            long long w = weight(u, v);
            if (w < key[v]) key[v] = w;
        }
    }
    return total;
}

int main() {
    int n, m;
    cin >> n >> m;
    vector<vector<Edge>> graph(n + 1);
    vector<vector<long long>> best(n + 1, vector<long long>(n + 1, INF));  // demo only: lightest a-b edge
    for (int i = 0; i < m; ++i) {
        int a, b;
        long long w;
        cin >> a >> b >> w;
        graph[a].push_back({b, w});
        graph[b].push_back({a, w});
        if (a != b) best[a][b] = best[b][a] = min(best[a][b], w);
    }
    PrimResult r = prim(graph, 1);
    if (!r.connected) {
        cout << "IMPOSSIBLE\n";
    } else {
        cout << r.total << '\n';
        for (int v = 1; v <= n; ++v) cout << r.parent[v] << (v < n ? ' ' : '\n');
    }
    long long dense = prim_dense(n, [&](int u, int v) { return best[u][v]; });
    if (dense == INF) cout << "IMPOSSIBLE\n";
    else cout << dense << '\n';
    return 0;
}
