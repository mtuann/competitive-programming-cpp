// Problem: Task Assignment
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/2129
// Topic: assignment problem as a min-cost flow (variant of the Hungarian solution)
// Idea: source 0 -> employee i (cap 1, cost 0), employee i -> task j (cap 1, cost c[i][j]), task j -> sink
//   (cap 1, cost 0). A flow of n units is a perfect assignment, and the min-cost flow is the cheapest one.
//   Successive shortest paths with Dijkstra on reduced costs (templates/graphs/min-cost-flow.cpp): n augmentations
//   on n^2 + 2n edges, O(n * n^2 log n), about 6 * 10^7 steps at n = 200. The assignment is read back from the
//   saturated employee -> task arcs. Employees are vertices 1..n, task j is vertex n + j, sink 2n + 1.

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
        Edge a{v, static_cast<int>(g[v].size()), cap, cost};
        Edge b{u, static_cast<int>(g[u].size()), 0, -cost};
        g[u].push_back(a);
        g[v].push_back(b);
        return static_cast<int>(g[u].size()) - 1;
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
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    const int S = 0, T = 2 * n + 1;
    MinCostFlow mcf(2 * n + 2);
    vector<vector<int>> arc(n + 1, vector<int>(n + 1));  // arc[i][j]: index of employee i -> task j in g[i]
    for (int i = 1; i <= n; ++i)
        for (int j = 1; j <= n; ++j) {
            long long c;
            cin >> c;
            arc[i][j] = mcf.add_edge(i, n + j, 1, c);
        }
    for (int i = 1; i <= n; ++i) mcf.add_edge(S, i, 1, 0), mcf.add_edge(n + i, T, 1, 0);
    auto [flow, cost] = mcf.min_cost_flow(S, T, n);  // flow == n: the complete bipartite graph always has one
    cout << cost << '\n';
    for (int i = 1; i <= n; ++i)
        for (int j = 1; j <= n; ++j)
            if (mcf.g[i][arc[i][j]].cap == 0) cout << i << ' ' << j << '\n';  // saturated: employee i does task j
    return 0;
}
