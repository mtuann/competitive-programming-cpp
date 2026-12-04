// Problem: 11594 - All Pairs Maximum Flow
// Judge: UVa
// Source URL: https://onlinejudge.org/external/115/11594.pdf
// Topic: Gomory-Hu tree
// Idea: the n x n matrix of maximum flows of an undirected network is the matrix of minimum cuts: build the
//   Gomory-Hu tree with n - 1 max flows and fill each row by one DFS over the tree (path minimum).
// Complexity: n - 1 Dinic runs on at most n(n-1)/2 edges (n <= 200), plus O(n^2) for the matrix.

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
    int cases;
    if (scanf("%d", &cases) != 1) return 0;
    for (int tc = 1; tc <= cases; ++tc) {
        int n;
        scanf("%d", &n);
        vector<vector<long long>> a(n + 1, vector<long long>(n + 1));
        for (int i = 1; i <= n; ++i)
            for (int j = 1; j <= n; ++j) scanf("%lld", &a[i][j]);
        GomoryHu gh(n);
        for (int i = 1; i <= n; ++i)
            for (int j = i + 1; j <= n; ++j)
                if (a[i][j] > 0) gh.add_edge(i, j, a[i][j]);
        gh.build();
        vector<vector<pair<int, long long>>> tree(n + 1);
        for (int v = 2; v <= n; ++v) tree[v].push_back({gh.parent[v], gh.weight[v]}), tree[gh.parent[v]].push_back({v, gh.weight[v]});
        printf("Case #%d:\n", tc);
        for (int s = 1; s <= n; ++s) {
            vector<long long> best(n + 1, -1);
            best[s] = LLONG_MAX;
            vector<int> st = {s};
            while (!st.empty()) {
                int u = st.back();
                st.pop_back();
                for (auto [v, w] : tree[u])
                    if (best[v] < 0) best[v] = min(best[u], w), st.push_back(v);
            }
            for (int t = 1; t <= n; ++t) printf("%lld%c", t == s ? 0LL : best[t], t == n ? '\n' : ' ');
        }
    }
    return 0;
}
