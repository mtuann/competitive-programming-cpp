// Luogu P4716 【模板】最小树形图 (minimum arborescence): the total weight of a minimum arborescence rooted at r,
// or -1 when some vertex cannot be reached from r.
// Limits: n <= 100, m <= 10^4, 1 <= w <= 10^6, 1 s / 250 MB. Statement checked against the teacher's saved copy
// on 2026-12-03 (self-loops and parallel edges are not excluded by the statement; both are handled).
// Approach: Chu-Liu / Edmonds contraction, O(n m) = 10^6 steps: templates/graphs/directed-mst-chu-liu.cpp unchanged.
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/directed-mst/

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
