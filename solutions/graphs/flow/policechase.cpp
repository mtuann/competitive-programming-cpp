// Problem: Police Chase
// Judge: CSES (1695)
// Source URL: https://cses.fi/problemset/task/1695
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/flow/policechase/
// Idea: every two-way street is two directed edges of capacity 1; the maximum flow from 1 to n is the fewest
//   streets to close (max-flow min-cut). After the flow, min_cut_side(1) gives the source side S; the streets with
//   exactly one end in S form a minimum cut. Dinic from templates/graphs/dinic.cpp, vertices 1..n as read.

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

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    cin >> n >> m;
    Dinic d(n + 1);
    vector<pair<int, int>> streets(m);
    for (auto &[a, b] : streets) {
        cin >> a >> b;
        d.add_edge(a, b, 1);  // a two-way street: one directed edge each way
        d.add_edge(b, a, 1);
    }
    long long k = d.max_flow(1, n);
    vector<bool> side = d.min_cut_side(1);
    cout << k << '\n';
    for (auto [a, b] : streets)
        if (side[a] != side[b]) cout << a << ' ' << b << '\n';  // exactly k streets cross the cut
    return 0;
}
