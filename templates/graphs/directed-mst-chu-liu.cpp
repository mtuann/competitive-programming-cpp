// Template: minimum arborescence (directed MST) rooted at r, Chu-Liu / Edmonds contraction, O(V E)
// Signal: "every vertex must be reachable from r along chosen one-way edges, minimize the total weight";
//         undirected MST algorithms (Kruskal, Prim) are wrong on directed edges.
// Assumes: vertices 1..n, root r in 1..n, edges u -> v with any integer weights (negative allowed); self-loops and
//          parallel edges allowed (self-loops are never used). Edges are taken by value: the contraction rewrites them.
// Exposes: optional<long long> directed_mst(n, r, edges): the minimum total weight, or nullopt when some vertex is
//          not reachable from r. Weight only; for the edge set use directed-mst-tarjan.cpp.
// Complexity: at most n - 1 contraction rounds (each removes at least one vertex), O(n + m) per round: O(n m) time,
//             O(n + m) memory.
// Main trap: an edge u -> v that survives a contraction must lose in[v] of its ORIGINAL head v (read before
//            relabeling), and the root must keep in[r] = 0 so it is never part of a cycle.
// Demo input: n m r, then m lines "u v w" (Luogu P4716); prints the weight or -1.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/directed-mst/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/directed-mst/p4716/

#include <climits>
#include <iostream>
#include <optional>
#include <vector>

using namespace std;

struct DEdge {
    int u, v;
    long long w;
};

optional<long long> directed_mst(int n, int r, vector<DEdge> edges) {
    const long long INF = LLONG_MAX;
    long long total = 0;
    while (true) {
        // 1. Cheapest incoming edge of every vertex.
        vector<long long> in(n + 1, INF);
        vector<int> pre(n + 1, 0);
        for (const DEdge& e : edges)
            if (e.u != e.v && e.w < in[e.v]) in[e.v] = e.w, pre[e.v] = e.u;
        for (int v = 1; v <= n; ++v)
            if (v != r && in[v] == INF) return nullopt;  // nothing enters v: unreachable
        in[r] = 0;
        // 2. Take them all; find the cycles of the graph v -> pre[v] (every vertex has one out-arc but r).
        int cnt = 0;
        vector<int> id(n + 1, 0), seen(n + 1, 0);
        for (int v = 1; v <= n; ++v) {
            total += in[v];
            int x = v;
            while (x != r && !id[x] && !seen[x]) seen[x] = v, x = pre[x];  // stop at r, a cycle, or a seen vertex
            if (x != r && !id[x] && seen[x] == v) {  // walked back into this walk: x is on a new cycle
                ++cnt;
                for (int y = pre[x]; y != x; y = pre[y]) id[y] = cnt;
                id[x] = cnt;
            }
        }
        if (cnt == 0) return total;  // no cycle: the chosen edges form the arborescence
        // 3. Contract every cycle to one vertex; the other vertices keep their own label.
        for (int v = 1; v <= n; ++v)
            if (!id[v]) id[v] = ++cnt;
        vector<DEdge> next;
        next.reserve(edges.size());
        for (const DEdge& e : edges) {
            int a = id[e.u], b = id[e.v];
            if (a != b) next.push_back({a, b, e.w - in[e.v]});  // entering b replaces the edge in[e.v]
        }
        edges.swap(next);
        n = cnt;
        r = id[r];
    }
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m, r;
    if (!(cin >> n >> m >> r)) return 0;
    vector<DEdge> edges(m);
    for (DEdge& e : edges) cin >> e.u >> e.v >> e.w;
    optional<long long> best = directed_mst(n, r, edges);
    cout << (best ? *best : -1) << '\n';
    return 0;
}
