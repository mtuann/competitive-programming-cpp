// Template: min-cut modeling: maximum-weight closure (project selection) with Dinic, and reading the cut
// Signal: choose a subset of items with weights (profits > 0, costs < 0) under rules "taking i forces taking j";
//   maximize the total weight. More generally: every s-t min cut model (two sides = two choices per item).
// Assumes: items 1..n with weight w[i] (w[0] unused); s = 0 and t = n + 1, so Dinic has n + 2 vertices;
//   a rule "i needs j" is an edge i -> j of capacity INF, where INF exceeds the sum of all positive weights.
// Exposes: Dinic (add_edge, max_flow, min_cut_side), max_weight_closure(w, needs) -> {best, chosen}.
// Complexity: one max flow on n + 2 vertices and n + |needs| edges: Dinic O(V^2 E) in the worst case, far less in
//   practice; O(V + E) memory. Reading the cut is one BFS on the residual graph after max_flow.
//   The DFS of Dinic has recursion depth <= the level of t, up to V - 1: a path of 2*10^5 vertices overflows an 8 MB stack.
// Main trap: an INF that is not larger than the sum of the finite capacities (the cut may then break a rule),
//   or a "needs" edge in the wrong direction (i -> j means: i on the source side forces j on the source side).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/min-cut-modeling/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/min-cut-modeling/mul/

#include <iostream>
#include <limits>
#include <queue>
#include <utility>
#include <vector>

using namespace std;

struct Dinic {
    struct Edge {
        int to, rev;
        long long cap;
    };

    int n;
    vector<vector<Edge>> g;
    vector<int> level, ptr;

    explicit Dinic(int n) : n(n), g(n), level(n), ptr(n) {}

    void add_edge(int u, int v, long long cap) {
        Edge a{v, static_cast<int>(g[v].size()), cap};
        Edge b{u, static_cast<int>(g[u].size()), 0};
        g[u].push_back(a);
        g[v].push_back(b);
    }

    bool bfs(int s, int t) {
        fill(level.begin(), level.end(), -1);
        queue<int> q;
        level[s] = 0;
        q.push(s);
        while (!q.empty()) {
            int u = q.front();
            q.pop();
            for (const Edge &e : g[u]) {
                if (e.cap > 0 && level[e.to] == -1) {
                    level[e.to] = level[u] + 1;
                    q.push(e.to);
                }
            }
        }
        return level[t] != -1;
    }

    long long dfs(int u, int t, long long pushed) {
        if (u == t || pushed == 0) return pushed;
        for (int &cid = ptr[u]; cid < static_cast<int>(g[u].size()); ++cid) {
            Edge &e = g[u][cid];
            if (e.cap == 0 || level[e.to] != level[u] + 1) continue;
            long long tr = dfs(e.to, t, min(pushed, e.cap));
            if (tr == 0) continue;
            e.cap -= tr;
            g[e.to][e.rev].cap += tr;
            return tr;
        }
        return 0;
    }

    long long max_flow(int s, int t) {
        long long flow = 0;
        while (bfs(s, t)) {
            fill(ptr.begin(), ptr.end(), 0);
            while (long long pushed = dfs(s, t, numeric_limits<long long>::max() / 4)) {
                flow += pushed;
            }
        }
        return flow;
    }

    // After max_flow(s, t): side[v] = true iff v is reachable from s in the residual graph (the source side S of
    // a minimum cut). The cut edges are the original edges u -> v with side[u] && !side[v].
    vector<bool> min_cut_side(int s) {
        vector<bool> side(n, false);
        queue<int> q;
        side[s] = true;
        q.push(s);
        while (!q.empty()) {
            int u = q.front();
            q.pop();
            for (const Edge &e : g[u])
                if (e.cap > 0 && !side[e.to]) side[e.to] = true, q.push(e.to);
        }
        return side;
    }
};

// Maximum-weight closure: choose C subset of {1..n} with "i in C and (i, j) in needs => j in C", maximizing
// sum of w[i] over C. Returns the best total and chosen[i] (true = i in C). Value = (sum of positive w) - min cut.
pair<long long, vector<bool>> max_weight_closure(const vector<long long>& w, const vector<pair<int, int>>& needs) {
    int n = (int)w.size() - 1, s = 0, t = n + 1;
    long long positive = 0;
    for (int i = 1; i <= n; ++i)
        if (w[i] > 0) positive += w[i];
    const long long INF = positive + 1;  // larger than any finite cut
    Dinic d(n + 2);
    for (int i = 1; i <= n; ++i) {
        if (w[i] > 0) d.add_edge(s, i, w[i]);   // cut = give up the profit of i
        if (w[i] < 0) d.add_edge(i, t, -w[i]);  // cut = pay the cost of i
    }
    for (auto [i, j] : needs) d.add_edge(i, j, INF);  // never cut: i chosen, j not chosen
    long long cut = d.max_flow(s, t);
    vector<bool> side = d.min_cut_side(s), chosen(n + 1, false);
    for (int i = 1; i <= n; ++i) chosen[i] = side[i];
    return {positive - cut, chosen};
}

int main() {
    // The topic page's example: gems 1..6, keeping gem i forces keeping every divisor of i.
    vector<long long> w = {0, -4, 3, -2, 5, 1, 1};
    vector<pair<int, int>> needs;
    for (int i = 2; i <= 6; ++i)
        for (int d = 1; d < i; ++d)
            if (i % d == 0) needs.push_back({i, d});
    auto [best, chosen] = max_weight_closure(w, needs);
    cout << best << '\n';  // 5: keep 1, 2, 4, 5
    for (int i = 1; i <= 6; ++i)
        if (chosen[i]) cout << i << ' ';
    cout << '\n';
    return 0;
}
