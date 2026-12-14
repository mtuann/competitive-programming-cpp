// Template: Gomory-Hu tree (Gusfield's algorithm: n - 1 max flows, no contraction)
// Signal: one undirected graph with capacities and the minimum cut of MANY pairs: "for every pair", "q queries
//   min cut(u, v)", "count pairs with min cut <= x", "the all-pairs max-flow matrix".
// Assumes: vertices 1..n as read from the input (GomoryHu gh(n)); undirected edges with capacities >= 0
//   (long long); parallel edges add up, self-loops are ignored; call build() once after all add_edge calls.
// Exposes: GomoryHu with add_edge(u, v, c); build(): the tree is parent[v] (vertex 1 is the root, parent[1] = 0)
//   and weight[v] = the capacity of the tree edge v - parent[v]; min_cut(u, v): the smallest weight on the tree path
//   = the minimum u-v cut of the graph, O(n) per query. Removing the tree edge v - parent[v] splits the tree into two
//   parts; that vertex partition is a minimum v-parent[v] cut of the graph (the cut-tree property).
// Complexity: n - 1 Dinic runs on the whole graph (O(n * V^2 E) worst case, far less in practice); memory O(n + m).
// Main trap: reparenting only the vertices after s (that gives correct values but not the cuts); forgetting the
//   swap when parent[t] lies on s's side; summing the weights on a path instead of taking the minimum; running it on
//   a directed graph (no cut tree exists in general).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/gomory-hu/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/gomory-hu/mcquery/

#include <algorithm>
#include <climits>
#include <cstdio>
#include <queue>
#include <utility>
#include <vector>

using namespace std;

struct GomoryHu {
    struct Edge {
        int to, rev;
        long long cap, init;
    };
    int n;
    vector<vector<Edge>> g;
    vector<int> level, ptr, parent;
    vector<long long> weight;

    explicit GomoryHu(int n) : n(n), g(n + 1), level(n + 1), ptr(n + 1) {}

    void add_edge(int u, int v, long long c) {  // undirected: one arc pair, capacity c both ways
        if (u == v) return;
        g[u].push_back({v, static_cast<int>(g[v].size()), c, c});
        g[v].push_back({u, static_cast<int>(g[u].size()) - 1, c, c});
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
        if (u == t) return pushed;
        for (int &i = ptr[u]; i < static_cast<int>(g[u].size()); ++i) {
            Edge &e = g[u][i];
            if (e.cap == 0 || level[e.to] != level[u] + 1) continue;
            long long d = dfs(e.to, t, min(pushed, e.cap));
            if (d == 0) continue;
            e.cap -= d;
            g[e.to][e.rev].cap += d;
            return d;
        }
        return 0;
    }

    // Max flow from s to t on fresh capacities; afterwards level[v] != -1 exactly for the vertices reachable from s
    // in the residual graph (the s side of a minimum s-t cut), because the last BFS failed.
    long long max_flow(int s, int t) {
        for (auto &adj : g)
            for (Edge &e : adj) e.cap = e.init;
        long long flow = 0;
        while (bfs(s, t)) {
            fill(ptr.begin(), ptr.end(), 0);
            while (long long d = dfs(s, t, LLONG_MAX)) flow += d;
        }
        return flow;
    }

    void build() {
        parent.assign(n + 1, 1);
        weight.assign(n + 1, 0);
        if (n >= 1) parent[1] = 0;
        for (int s = 2; s <= n; ++s) {
            int t = parent[s];
            long long f = max_flow(s, t);  // X = {v : level[v] != -1} is s's side of a minimum s-t cut
            weight[s] = f;
            for (int i = 1; i <= n; ++i)
                if (i != s && level[i] != -1 && parent[i] == t) parent[i] = s;
            if (parent[t] != 0 && level[parent[t]] != -1) {  // t's parent is on s's side: s takes t's place
                parent[s] = parent[t];
                parent[t] = s;
                weight[s] = weight[t];
                weight[t] = f;
            }
        }
    }

    long long min_cut(int u, int v) const {  // smallest weight on the tree path u - v (u != v)
        vector<int> depth(n + 1, -1);
        auto dep = [&](auto &&self, int x) -> int {
            if (depth[x] != -1) return depth[x];
            return depth[x] = parent[x] == 0 ? 0 : self(self, parent[x]) + 1;
        };
        long long best = LLONG_MAX;
        int du = dep(dep, u), dv = dep(dep, v);
        while (u != v) {
            if (du >= dv) best = min(best, weight[u]), u = parent[u], --du;
            else best = min(best, weight[v]), v = parent[v], --dv;
        }
        return best;
    }
};

int main() {
    // The topic page's worked example (the 6-vertex example of Wikipedia's Gomory-Hu tree article, 1-based).
    GomoryHu gh(6);
    int es[9][3] = {{1, 2, 1}, {1, 3, 7}, {2, 3, 1}, {2, 4, 3}, {2, 5, 2}, {3, 5, 4}, {4, 5, 1}, {4, 6, 6}, {5, 6, 2}};
    for (auto &e : es) gh.add_edge(e[0], e[1], e[2]);
    gh.build();
    for (int v = 2; v <= 6; ++v) printf("%d - %d : %lld\n", v, gh.parent[v], gh.weight[v]);
    printf("min_cut(1, 6) = %lld\n", gh.min_cut(1, 6));
    return 0;
}
