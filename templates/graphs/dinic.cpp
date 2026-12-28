// Template: Dinic max flow (BFS level graph + blocking flow by DFS with current-edge pointers) and the min cut
// Signal: max-flow / min-cut on a moderate network: "how much can get from s to t", "fewest edges to cut".
// Assumes: Dinic d(N) has vertices 0..N-1; for 1-based input (vertices 1..n) create Dinic d(n + 1) and use the
//   vertex numbers as read (vertex 0 unused, or free for a super source). Directed edges with integral
//   capacities >= 0 (an undirected edge = two directed edges); s != t; long long capacities and flow.
// Exposes: Dinic with add_edge(u, v, cap), max_flow(s, t), min_cut_side(s) (call after max_flow).
// Complexity: O(V^2 E) worst case, O(E sqrt(V)) on unit networks (matching); memory 2 arcs of 16 bytes per edge;
//   recursion depth <= the level of t, up to V - 1: a path of 2*10^5 vertices overflows an 8 MB stack.
// Main trap: forgetting the reverse arc (cap 0) or updating only the forward arc; reading the cut before the flow
//   is maximum; max_flow(s, s) never stops.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/flow/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/flow/policechase/

#include <iostream>
#include <limits>
#include <queue>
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
        Edge a{v, static_cast<int>(g[v].size()) + (u == v), cap};  // + 1 for a self-loop: a itself comes first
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

int main() {
    // The topic page's worked example: vertices 1..6, s = 1, t = 6 (vertex 0 unused).
    int n = 6;
    Dinic d(n + 1);
    int eu[] = {1, 1, 2, 2, 3, 4, 5}, ev[] = {2, 5, 4, 3, 6, 6, 4};
    long long ec[] = {2, 3, 2, 1, 3, 2, 1};
    for (int i = 0; i < 7; ++i) d.add_edge(eu[i], ev[i], ec[i]);
    cout << d.max_flow(1, n) << '\n';  // 3
    vector<bool> side = d.min_cut_side(1);
    for (int i = 0; i < 7; ++i)
        if (side[eu[i]] && !side[ev[i]]) cout << eu[i] << ' ' << ev[i] << '\n';  // cut: 1 2 and 5 4
    return 0;
}
