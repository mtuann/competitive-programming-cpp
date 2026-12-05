// Template: segment-tree graph (range edges)
// Signal: edges go from a vertex to every vertex of a range [l, r], from a range to a vertex, or from a range to a range,
//         and listing them one by one would be O(n) edges each (O(n^2) in all).
// Assumes: vertices 1..n; weights >= 0 for dijkstra(), exactly 0 or 1 for zero_one_bfs().
// Exposes: SegmentTreeGraph g(n); g.add_edge(u, v, w); g.add_vertex_to_range(u, l, r, w);
//          g.add_range_to_vertex(l, r, v, w); g.add_range_to_range(l1, r1, l2, r2, w);
//          g.leaf(v) = node id of vertex v; g.dijkstra(init) and g.zero_one_bfs(source) -> dist over all node ids.
// Node ids: out tree 1..2S-1 (S = power of two >= n, leaves S..S+n-1 are the vertices), in tree internal nodes
//           2S+1..3S-1, helper nodes (one per range-to-range edge) from 3S on. The two trees share their leaves.
// Complexity: 3S nodes + helpers, 4(S - 1) tree edges; each range edge adds at most 2 log2(S) edges.
//             Dijkstra O((V + E) log E) on that graph.
// Main trap: one tree with 0-edges in both directions joins every leaf to every other leaf at cost 0: keep an
//            "out" tree (parent -> child) and an "in" tree (child -> parent).
// Demo input: Codeforces 786B Legacy: n q s, then q plans "1 v u w", "2 v l r w" (v -> [l, r]), "3 v l r w" ([l, r] -> v).
// Demo output: the cheapest cost from s to every planet 1..n on one line, -1 = unreachable.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/segment-tree-graph/
//   Notebook: https://mtuann.github.io/competitive-programming-cpp/notebook/graph-cheatsheet/

#include <deque>
#include <functional>
#include <iostream>
#include <limits>
#include <queue>
#include <vector>

using namespace std;

const long long INF = numeric_limits<long long>::max() / 4;

struct SegmentTreeGraph {
    struct Edge {
        int to;
        long long w;
    };
    int n, S;
    vector<vector<Edge>> adj;

    explicit SegmentTreeGraph(int n_) : n(n_), S(1) {
        while (S < n) S *= 2;
        adj.assign(3 * S, {});
        for (int k = 1; k < S; ++k)
            for (int c : {2 * k, 2 * k + 1}) {
                adj[k].push_back({c, 0});              // out tree: parent -> child
                adj[in_id(c)].push_back({in_id(k), 0});  // in tree: child -> parent
            }
    }
    int leaf(int v) const { return S + v - 1; }
    int in_id(int k) const { return k >= S ? k : 2 * S + k; }  // leaves are shared
    int node_count() const { return static_cast<int>(adj.size()); }

    // Calls f(k) for the canonical out-tree nodes k whose leaves together are exactly l..r (1 <= l <= r <= n).
    template <class F>
    void cover(int l, int r, F f) const {
        for (int lo = leaf(l), hi = leaf(r) + 1; lo < hi; lo /= 2, hi /= 2) {
            if (lo & 1) f(lo++);
            if (hi & 1) f(--hi);
        }
    }

    void add_edge(int u, int v, long long w) { adj[leaf(u)].push_back({leaf(v), w}); }
    void add_vertex_to_range(int u, int l, int r, long long w) {
        cover(l, r, [&](int k) { adj[leaf(u)].push_back({k, w}); });
    }
    void add_range_to_vertex(int l, int r, int v, long long w) {
        cover(l, r, [&](int k) { adj[in_id(k)].push_back({leaf(v), w}); });
    }
    void add_range_to_range(int l1, int r1, int l2, int r2, long long w) {
        int h = node_count();  // one helper node, so the cost is O(log n) edges, not O(log^2 n)
        adj.emplace_back();
        cover(l1, r1, [&](int k) { adj[in_id(k)].push_back({h, 0}); });
        cover(l2, r2, [&](int k) { adj[h].push_back({k, w}); });
    }

    // init[id] = starting distance of node id (INF = not a source); several sources with different values are fine.
    vector<long long> dijkstra(vector<long long> dist) const {
        dist.resize(node_count(), INF);
        using Item = pair<long long, int>;
        priority_queue<Item, vector<Item>, greater<Item>> pq;
        for (int x = 0; x < node_count(); ++x)
            if (dist[x] < INF) pq.push({dist[x], x});
        while (!pq.empty()) {
            auto [d, x] = pq.top();
            pq.pop();
            if (d != dist[x]) continue;  // stale entry
            for (const Edge &e : adj[x])
                if (d + e.w < dist[e.to]) {
                    dist[e.to] = d + e.w;
                    pq.push({dist[e.to], e.to});
                }
        }
        return dist;
    }
    vector<long long> dijkstra_from(int s) const {
        vector<long long> init(node_count(), INF);
        init[leaf(s)] = 0;
        return dijkstra(init);
    }

    // Every weight must be 0 or 1 (tree edges are 0).
    vector<long long> zero_one_bfs(int s) const {
        vector<long long> dist(node_count(), INF);
        deque<int> dq;
        dist[leaf(s)] = 0;
        dq.push_back(leaf(s));
        while (!dq.empty()) {
            int x = dq.front();
            dq.pop_front();
            for (const Edge &e : adj[x])
                if (dist[x] + e.w < dist[e.to]) {
                    dist[e.to] = dist[x] + e.w;
                    if (e.w == 0) dq.push_front(e.to);
                    else dq.push_back(e.to);
                }
        }
        return dist;
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q, s;
    cin >> n >> q >> s;
    SegmentTreeGraph g(n);
    for (int i = 0; i < q; ++i) {
        int type;
        cin >> type;
        if (type == 1) {
            int v, u;
            long long w;
            cin >> v >> u >> w;
            g.add_edge(v, u, w);
        } else {
            int v, l, r;
            long long w;
            cin >> v >> l >> r >> w;
            if (type == 2) g.add_vertex_to_range(v, l, r, w);
            else g.add_range_to_vertex(l, r, v, w);
        }
    }
    vector<long long> dist = g.dijkstra_from(s);
    for (int v = 1; v <= n; ++v) {
        long long d = dist[g.leaf(v)];
        cout << (d >= INF ? -1 : d) << (v < n ? ' ' : '\n');
    }
    return 0;
}
