// Problem: MINCOST - Luồng với chi phí nhỏ nhất
// Judge: VNOJ
// Source URL: https://oj.vnoi.info/problem/mincost
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/min-cost-flow/
// Idea: every two-way road u - v (cost c, capacity d) becomes two directed edges u -> v and v -> u, each with
//   capacity d and cost c; send exactly k units from s to f with the template's successive shortest paths
//   (vertices 1..n as read: MinCostFlow mcf(n + 1)). Print -1 if fewer than k units fit. Otherwise print each road's
//   net flow: if both directions carry flow, cancel the smaller amount (that never raises the cost, costs are >= 0).
// Parallel roads: the statement guarantees each road appears at most once, but if two input lines name the
//   same pair, they are two separate roads (each with its own cost and capacity): every input line becomes
//   its own pair of arcs and gets its own output line. Nothing is merged or dropped.
// Totals: the cost can reach k * c = 30000 * 1e9, so costs, distances and the total are long long.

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
    int n, m, s, f;
    long long k;
    if (!(cin >> n >> m >> k >> s >> f)) return 0;
    MinCostFlow mcf(n + 1);
    vector<int> u(m), v(m), iuv(m), ivu(m);
    for (int i = 0; i < m; ++i) {
        long long c, d;
        cin >> u[i] >> v[i] >> c >> d;
        iuv[i] = mcf.add_edge(u[i], v[i], d, c);  // index of the forward arc in g[u]
        ivu[i] = mcf.add_edge(v[i], u[i], d, c);
    }
    auto [flow, cost] = mcf.min_cost_flow(s, f, k);
    if (flow < k) {
        cout << -1 << '\n';
        return 0;
    }
    auto used = [&](int a, int idx) {  // flow on an edge = capacity now on its reverse arc
        const auto &e = mcf.g[a][idx];
        return mcf.g[e.to][e.rev].cap;
    };
    cout << cost << '\n';
    for (int i = 0; i < m; ++i) {
        long long ab = used(u[i], iuv[i]), ba = used(v[i], ivu[i]);
        long long cancel = min(ab, ba);
        ab -= cancel, ba -= cancel;
        if (ab > 0) cout << u[i] << ' ' << v[i] << ' ' << ab << '\n';
        if (ba > 0) cout << v[i] << ' ' << u[i] << ' ' << ba << '\n';
    }
    cout << "0 0 0\n";
    return 0;
}
