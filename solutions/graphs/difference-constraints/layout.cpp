// Problem: Layout (USACO 2005 December Gold; POJ 3169)
// Judge: Luogu
// Source URL: https://www.luogu.com.cn/problem/P4878
// Topic: shortest paths, difference constraints with Bellman-Ford
// Idea: every condition is "x_v - x_u <= c", an edge u -> v of weight c: like (A, B, D) gives A -> B with D,
// dislike (A, B, D) gives B -> A with -D, and the line order x_i <= x_{i+1} gives i + 1 -> i with 0.
// 1. Feasible iff the graph has no negative cycle anywhere: Bellman-Ford from a virtual source (all dist = 0).
// 2. Then max (x_N - x_1) = shortest distance from 1 to N; -2 when N is unreachable from 1 (unbounded).

#include <iostream>
#include <tuple>
#include <vector>

using namespace std;

const long long INF = 4e18;
using Edge = tuple<int, int, long long>;

// Bellman-Ford with dist given as the start; returns false if round n still improves (a negative cycle that
// the start reaches).
bool relax_all(int n, const vector<Edge> &edges, vector<long long> &dist) {
    for (int round = 1; round <= n; ++round) {
        bool changed = false;
        for (auto [u, v, w] : edges)
            if (dist[u] != INF && dist[u] + w < dist[v]) dist[v] = dist[u] + w, changed = true;
        if (!changed) return true;
    }
    return false;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, ml, md;
    cin >> n >> ml >> md;
    vector<Edge> edges;
    for (int i = 0; i < ml; ++i) {
        int a, b;
        long long d;
        cin >> a >> b >> d;
        edges.emplace_back(a, b, d);  // x_b - x_a <= d
    }
    for (int i = 0; i < md; ++i) {
        int a, b;
        long long d;
        cin >> a >> b >> d;
        edges.emplace_back(b, a, -d);  // x_b - x_a >= d  <=>  x_a - x_b <= -d
    }
    for (int i = 1; i < n; ++i) edges.emplace_back(i + 1, i, 0);  // x_i <= x_{i+1}

    vector<long long> dist(n + 1, 0);  // virtual source: a 0-edge to every cow
    dist[0] = INF;
    if (!relax_all(n, edges, dist)) {
        cout << -1 << '\n';
        return 0;
    }
    dist.assign(n + 1, INF);
    dist[1] = 0;
    relax_all(n, edges, dist);  // no negative cycle exists now
    cout << (dist[n] == INF ? -2 : dist[n]) << '\n';
    return 0;
}
