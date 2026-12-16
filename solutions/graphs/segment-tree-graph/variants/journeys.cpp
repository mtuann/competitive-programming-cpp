// Problem: P6348 [PA 2011] Journeys (variant: the template as it is)
// Judge: Luogu
// Source URL: https://www.luogu.com.cn/problem/P6348
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/segment-tree-graph/journeys/
// Topic: segment tree graph (range-to-range rules both ways, 0-1 BFS)
// Idea: the template's SegmentTreeGraph unchanged: two add_range_to_range calls of cost 1 per line (each makes its
//       own helper node), then zero_one_bfs(P). Every tree edge is stored with a long long weight, so this version
//       took 267 MB on the kit's random max test (the main solution: 128 MB); both fit in 500 MB.
// Complexity: O(n + m log n) nodes and edges, 0-1 BFS linear in them.

#include <cstdio>
#include <string>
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
    int n, m, P;
    if (scanf("%d %d %d", &n, &m, &P) != 3) return 0;
    SegmentTreeGraph g(n);
    for (int i = 0; i < m; ++i) {
        int a, b, c, d;
        scanf("%d %d %d %d", &a, &b, &c, &d);
        g.add_range_to_range(a, b, c, d, 1);  // each call has its own helper: one shared helper would join a..b to a..b
        g.add_range_to_range(c, d, a, b, 1);
    }
    vector<long long> dist = g.zero_one_bfs(P);
    string out;
    for (int v = 1; v <= n; ++v) out += to_string(dist[g.leaf(v)]) + '\n';
    fputs(out.c_str(), stdout);
    return 0;
}
