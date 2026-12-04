// Template: Chinese postman (route inspection): the shortest closed walk that uses every edge at least once
// Signal: "traverse every street / trail / corridor at least once and come back", "minimum total length", edges may be
//         repeated. Undirected: pair up the odd vertices by shortest paths (min-weight perfect matching). Directed:
//         send the degree imbalances along shortest paths at minimum cost (min-cost flow).
// Assumes: vertices 1..n read directly; weights >= 0 (long long); self-loops and parallel edges allowed; isolated
//          vertices are ignored. Undirected: n small enough for Floyd-Warshall (n <= ~400) and at most ~22 odd vertices
//          (bitmask DP). Directed: MinCostFlow is the same struct as min-cost-flow.cpp.
// Exposes: postman_undirected(n, edges) and postman_directed(n, edges): the length of the shortest closed walk through
//          every edge, or -1 if none exists (edges not all in one connected component; directed: not all in one
//          strongly connected component). m = 0 gives 0.
// Complexity: undirected O(n^3 + 2^k k) time for k odd vertices, O(n^2 + 2^k) memory; directed O(F (n + m) log n) for
//             F = total imbalance (successive shortest paths), O(n + m) memory.
// Main trap: the answer is (sum of all weights) + (extra cost); the extra paths go between odd (or unbalanced) vertices
//            along SHORTEST paths, which may use any edge, not only the direct edge between two odd vertices.
// Demo input: n m, then m edges "a b w"; demo output: the undirected answer and the directed answer (a -> b).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/eulerian-path-cycle/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/eulerian-path-cycle/joggingtrails/

#include <algorithm>
#include <functional>
#include <iostream>
#include <limits>
#include <numeric>
#include <queue>
#include <utility>
#include <vector>

using namespace std;

struct WEdge {
    int u, v;
    long long w;
};

// Every edge in one component (undirected) / one strongly connected component (directed)?
bool edges_connected(int n, const vector<WEdge> &edges, bool directed) {
    if (edges.empty()) return true;
    vector<vector<int>> fw(n + 1), bw(n + 1);
    for (const WEdge &e : edges) {
        fw[e.u].push_back(e.v);
        bw[e.v].push_back(e.u);
        if (!directed) fw[e.v].push_back(e.u), bw[e.u].push_back(e.v);
    }
    auto reach = [&](const vector<vector<int>> &g) {
        vector<char> seen(n + 1, 0);
        vector<int> st = {edges[0].u};
        seen[edges[0].u] = 1;
        while (!st.empty()) {
            int x = st.back();
            st.pop_back();
            for (int y : g[x])
                if (!seen[y]) seen[y] = 1, st.push_back(y);
        }
        return seen;
    };
    vector<char> a = reach(fw), b = reach(bw);
    for (const WEdge &e : edges)
        if (!a[e.u] || !b[e.u] || !a[e.v] || !b[e.v]) return false;
    return true;
}

long long postman_undirected(int n, const vector<WEdge> &edges) {
    if (!edges_connected(n, edges, false)) return -1;
    const long long INF = numeric_limits<long long>::max() / 4;
    vector<vector<long long>> d(n + 1, vector<long long>(n + 1, INF));
    vector<int> deg(n + 1, 0);
    long long total = 0;
    for (int v = 1; v <= n; ++v) d[v][v] = 0;
    for (const WEdge &e : edges) {
        total += e.w;
        deg[e.u]++, deg[e.v]++;  // a self-loop adds 2 to one vertex
        d[e.u][e.v] = min(d[e.u][e.v], e.w);
        d[e.v][e.u] = min(d[e.v][e.u], e.w);
    }
    for (int k = 1; k <= n; ++k)
        for (int i = 1; i <= n; ++i)
            if (d[i][k] < INF)
                for (int j = 1; j <= n; ++j) d[i][j] = min(d[i][j], d[i][k] + d[k][j]);
    vector<int> odd;
    for (int v = 1; v <= n; ++v)
        if (deg[v] % 2) odd.push_back(v);
    int k = odd.size();  // always even (handshake lemma)
    vector<long long> dp(1 << k, INF);  // dp[mask] = cheapest pairing of the odd vertices in mask
    dp[0] = 0;
    for (int mask = 1; mask < (1 << k); ++mask) {
        if (__builtin_popcount(mask) % 2) continue;
        int i = __builtin_ctz(mask);  // the lowest unpaired vertex must be paired with someone
        for (int j = i + 1; j < k; ++j)
            if (mask >> j & 1) dp[mask] = min(dp[mask], dp[mask ^ (1 << i) ^ (1 << j)] + d[odd[i]][odd[j]]);
    }
    return total + dp[(1 << k) - 1];
}

struct MinCostFlow {  // successive shortest paths with potentials (same as templates/graphs/min-cost-flow.cpp)
    struct Edge {
        int to, rev;
        long long cap, cost;
    };
    int n;
    vector<vector<Edge>> g;
    explicit MinCostFlow(int n) : n(n), g(n) {}
    void add_edge(int u, int v, long long cap, long long cost) {
        g[u].push_back({v, (int)g[v].size(), cap, cost});
        g[v].push_back({u, (int)g[u].size() - 1, 0, -cost});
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
                for (int i = 0; i < (int)g[u].size(); ++i) {
                    const Edge &e = g[u][i];
                    if (e.cap == 0) continue;
                    long long nd = cd + e.cost + pot[u] - pot[e.to];
                    if (nd < dist[e.to]) dist[e.to] = nd, pv[e.to] = u, pe[e.to] = i, pq.push({nd, e.to});
                }
            }
            if (dist[t] == INF) break;
            for (int i = 0; i < n; ++i)
                if (dist[i] < INF) pot[i] += dist[i];
            long long add = need - flow;
            for (int v = t; v != s; v = pv[v]) add = min(add, g[pv[v]][pe[v]].cap);
            for (int v = t; v != s; v = pv[v]) {
                Edge &e = g[pv[v]][pe[v]];
                e.cap -= add;
                g[e.to][e.rev].cap += add;
                cost += add * e.cost;
            }
            flow += add;
        }
        return {flow, cost};
    }
};

long long postman_directed(int n, const vector<WEdge> &edges) {
    if (!edges_connected(n, edges, true)) return -1;
    vector<long long> bal(n + 1, 0);  // bal[v] = in(v) - out(v)
    long long total = 0, need = 0;
    MinCostFlow f(n + 2);
    int S = 0, T = n + 1;
    const long long BIG = numeric_limits<long long>::max() / 8;
    for (const WEdge &e : edges) {
        total += e.w;
        bal[e.v]++, bal[e.u]--;
        f.add_edge(e.u, e.v, BIG, e.w);  // an edge may be repeated any number of times
    }
    for (int v = 1; v <= n; ++v) {
        if (bal[v] > 0) f.add_edge(S, v, bal[v], 0), need += bal[v];  // more in than out: must leave again
        if (bal[v] < 0) f.add_edge(v, T, -bal[v], 0);                 // more out than in: must be entered again
    }
    auto [flow, cost] = f.min_cost_flow(S, T, need);
    if (flow < need) return -1;  // cannot happen when strongly connected; kept as a guard
    return total + cost;
}

int main() {
    int n, m;
    cin >> n >> m;
    vector<WEdge> edges(m);
    for (WEdge &e : edges) cin >> e.u >> e.v >> e.w;
    cout << postman_undirected(n, edges) << '\n' << postman_directed(n, edges) << '\n';
    return 0;
}
