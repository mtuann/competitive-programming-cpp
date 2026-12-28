// Template: flow with lower bounds (feasible circulation; maximum and minimum s-t flow with lower bounds)
// Signal: every edge must carry at least lo and at most hi units: "find any feasible circulation", "each pipe needs a
//   minimum flow", "the largest / smallest s-t flow such that every edge carries at least lo".
// Assumes: vertices 1..n as read from the input (LowerBoundFlow lb(n)); n + 1 and n + 2 are the super source and the
//   super sink; directed edges with 0 <= lo <= hi; long long amounts. Call exactly one of feasible(), max_flow(s, t),
//   min_flow(s, t), once per object, after all add_edge calls; flow(id) is valid only after it reported success.
// Exposes: LowerBoundFlow with add_edge(u, v, lo, hi) -> edge id 0, 1, ...; feasible() -> bool;
//   max_flow(s, t) and min_flow(s, t) -> optional<long long> (nullopt = no flow meets every bound); flow(id).
// Complexity: one or two Dinic runs on n + 2 vertices, <= m + n + 2 edges: O(V^2 E) worst case, far less in practice;
//   memory 2 arcs of 16 bytes per edge;
//   recursion depth <= the level of t, up to V - 1: a path of 2*10^5 vertices overflows an 8 MB stack.
// Main trap: balance signs (bal[u] -= lo, bal[v] += lo); comparing the flow with the sum of all lo instead of the sum of
//   the positive balances; printing the flow of the reduced edge without adding lo back; for s-t flows, forgetting the
//   closing edge t -> s or keeping it during the second max flow.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/flow-lower-bounds/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/flow-lower-bounds/reactorcooling/

#include <algorithm>
#include <iostream>
#include <limits>
#include <optional>
#include <queue>
#include <vector>

using namespace std;

struct Dinic {
    struct Edge {
        int to, rev;
        long long cap;
    };
    vector<vector<Edge>> g;
    vector<int> level, ptr;

    explicit Dinic(int n) : g(n), level(n), ptr(n) {}

    // returns the index of the forward arc in g[u]
    int add_edge(int u, int v, long long cap) {
        int i = static_cast<int>(g[u].size());
        int j = static_cast<int>(g[v].size()) + (u == v);
        g[u].push_back({v, j, cap});
        g[v].push_back({u, i, 0});
        return i;
    }

    bool bfs(int s, int t) {
        fill(level.begin(), level.end(), -1);
        queue<int> q;
        level[s] = 0;
        q.push(s);
        while (!q.empty()) {
            int u = q.front();
            q.pop();
            for (const Edge &e : g[u])
                if (e.cap > 0 && level[e.to] == -1) level[e.to] = level[u] + 1, q.push(e.to);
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
            while (long long pushed = dfs(s, t, numeric_limits<long long>::max() / 4)) flow += pushed;
        }
        return flow;
    }
};

struct LowerBoundFlow {
    static constexpr long long INF = numeric_limits<long long>::max() / 4;
    int n, SS, TT;
    Dinic d;
    vector<long long> bal;               // bal[v] = (lower bounds into v) - (lower bounds out of v)
    vector<int> from, idx;               // edge id -> tail and arc index in d.g[tail]
    vector<long long> lo;

    explicit LowerBoundFlow(int n) : n(n), SS(n + 1), TT(n + 2), d(n + 3), bal(n + 3, 0) {}

    int add_edge(int u, int v, long long l, long long h) {
        from.push_back(u), lo.push_back(l);
        idx.push_back(d.add_edge(u, v, h - l));  // only the part above the lower bound is free
        bal[u] -= l;                             // u must send l more than it receives...
        bal[v] += l;                             // ...and v receives l more than it sends
        return static_cast<int>(lo.size()) - 1;
    }

    // flow on edge id = lower bound + what the reduced edge carries (the capacity its reverse arc gained)
    long long flow(int id) const {
        const Dinic::Edge &e = d.g[from[id]][idx[id]];
        return lo[id] + d.g[e.to][e.rev].cap;
    }

    bool feasible() {
        long long need = 0;
        for (int v = 1; v <= n; ++v) {
            if (bal[v] > 0) d.add_edge(SS, v, bal[v]), need += bal[v];
            if (bal[v] < 0) d.add_edge(v, TT, -bal[v]);
        }
        return d.max_flow(SS, TT) == need;       // every SS edge saturated <=> a feasible circulation exists
    }

    // the edges t -> s and s -> t turn an s-t flow of any value (net outflow of s) into a circulation;
    // after the check they are removed again
    optional<long long> st_flow(int s, int t, bool maximize) {
        int a = add_edge(t, s, 0, INF), b = add_edge(s, t, 0, INF);
        if (!feasible()) return nullopt;
        long long base = flow(a) - flow(b);      // value of one feasible s-t flow
        for (int id : {a, b}) {
            Dinic::Edge &e = d.g[from[id]][idx[id]];
            e.cap = d.g[e.to][e.rev].cap = 0;    // delete the closing edge and its reverse arc
        }
        for (int k = 0; k < 2; ++k) from.pop_back(), idx.pop_back(), lo.pop_back();
        return maximize ? base + d.max_flow(s, t) : base - d.max_flow(t, s);
    }
    optional<long long> max_flow(int s, int t) { return st_flow(s, t, true); }
    optional<long long> min_flow(int s, int t) { return st_flow(s, t, false); }
};

int main() {
    // Reactor Cooling's second sample: 4 vertices, every pipe has bounds [1, 3].
    LowerBoundFlow lb(4);
    int eu[] = {1, 2, 3, 4, 1, 4}, ev[] = {2, 3, 4, 1, 3, 2};
    for (int i = 0; i < 6; ++i) lb.add_edge(eu[i], ev[i], 1, 3);
    if (!lb.feasible()) {
        cout << "NO\n";
        return 0;
    }
    cout << "YES\n";
    for (int i = 0; i < 6; ++i) cout << lb.flow(i) << '\n';  // 1 2 3 2 1 1
    return 0;
}
