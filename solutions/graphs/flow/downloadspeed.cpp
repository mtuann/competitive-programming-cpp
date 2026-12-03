// Problem: Download Speed
// Judge: CSES (1694)
// Source URL: https://cses.fi/problemset/task/1694
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/flow/
// Idea: the connections are the edges of a flow network with capacities c, server s = 1, Kotivalo t = n; the answer
//   is the maximum flow. Dinic from templates/graphs/dinic.cpp, vertices 1..n as read (Dinic d(n + 1)).
//   Capacities up to 10^9 and m up to 1000 edges: the answer can reach 10^12, so everything is long long.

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

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    cin >> n >> m;
    Dinic d(n + 1);
    for (int i = 0; i < m; ++i) {
        int a, b;
        long long c;
        cin >> a >> b >> c;
        d.add_edge(a, b, c);  // directed: a can send to b
    }
    // n = 1: the server is Kotivalo's computer; max_flow(1, 1) would never stop, so print 0 (see the topic page).
    cout << (n == 1 ? 0 : d.max_flow(1, n)) << '\n';
    return 0;
}
