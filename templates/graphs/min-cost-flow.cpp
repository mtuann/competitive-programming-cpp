// Template: min-cost flow by successive shortest paths (Dijkstra on reduced costs with potentials)
// Signal: send `need` units from s to t (or as many as possible) when every unit pays the cost of the edges it uses.
// Assumes: MinCostFlow g(N) has vertices 0..N-1; for 1-based input create MinCostFlow g(n + 1) and use the vertex
//   numbers as read. Directed edges with capacity >= 0 and cost >= 0 (initial potentials 0 are then valid; negative
//   costs need Bellman-Ford potentials first); an undirected edge = two directed edges. long long everywhere.
// Exposes: MinCostFlow with add_edge(u, v, cap, cost) -> index of the forward arc in g[u], and
//   min_cost_flow(s, t, need) -> {flow, cost}; flow < need means `need` units cannot be sent.
//   Flow on an edge afterwards: g[v][g[u][idx].rev].cap (the reverse arc's capacity).
// Complexity: O(F * E log V) for F augmentations (at most `need`, one per path); memory 2 arcs of 24 bytes per edge.
// Main trap: a reverse arc must cost -cost; potentials of vertices Dijkstra did not reach stay unchanged.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/min-cost-flow/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/min-cost-flow/mincost/

#include <functional>
#include <iostream>
#include <limits>
#include <queue>
#include <utility>
#include <vector>

using namespace std;

struct MinCostFlow {
    struct Edge {
        int to, rev;
        long long cap, cost;
    };

    int n;
    vector<vector<Edge>> g;

    explicit MinCostFlow(int n) : n(n), g(n) {}

    int add_edge(int u, int v, long long cap, long long cost) {
        Edge a{v, static_cast<int>(g[v].size()) + (u == v), cap, cost};  // + 1 for a self-loop: a itself comes first
        Edge b{u, static_cast<int>(g[u].size()), 0, -cost};
        g[u].push_back(a);
        g[v].push_back(b);
        return b.rev;  // the index of a in g[u]
    }

    pair<long long, long long> min_cost_flow(int s, int t, long long need) {
        const long long INF = numeric_limits<long long>::max() / 4;
        vector<long long> pot(n, 0), dist(n);
        vector<int> pv(n), pe(n);
        long long flow = 0, cost = 0;

        while (flow < need) {
            fill(dist.begin(), dist.end(), INF);
            priority_queue<pair<long long, int>, vector<pair<long long, int>>, greater<pair<long long, int>>> pq;
            dist[s] = 0;
            pq.push({0, s});

            while (!pq.empty()) {
                auto [cd, u] = pq.top();
                pq.pop();
                if (cd != dist[u]) continue;
                for (int i = 0; i < static_cast<int>(g[u].size()); ++i) {
                    const Edge &e = g[u][i];
                    if (e.cap == 0) continue;
                    long long nd = cd + e.cost + pot[u] - pot[e.to];
                    if (nd < dist[e.to]) {
                        dist[e.to] = nd;
                        pv[e.to] = u;
                        pe[e.to] = i;
                        pq.push({nd, e.to});
                    }
                }
            }

            if (dist[t] == INF) break;
            for (int i = 0; i < n; ++i) {
                if (dist[i] < INF) pot[i] += dist[i];
            }

            long long add = need - flow;
            for (int v = t; v != s; v = pv[v]) {
                add = min(add, g[pv[v]][pe[v]].cap);
            }
            for (int v = t; v != s; v = pv[v]) {
                Edge &e = g[pv[v]][pe[v]];
                Edge &r = g[e.to][e.rev];
                e.cap -= add;
                r.cap += add;
                cost += add * e.cost;
            }
            flow += add;
        }

        return {flow, cost};
    }
};

int main() {
    // The topic page's worked example: vertices 1..4, s = 1, t = 4, every capacity 1; send 2 units.
    MinCostFlow mcf(5);
    mcf.add_edge(1, 2, 1, 1);
    mcf.add_edge(1, 3, 1, 3);
    mcf.add_edge(2, 3, 1, 1);
    mcf.add_edge(2, 4, 1, 3);
    mcf.add_edge(3, 4, 1, 1);
    auto [flow, cost] = mcf.min_cost_flow(1, 4, 2);
    cout << flow << ' ' << cost << '\n';  // 2 8
    return 0;
}
