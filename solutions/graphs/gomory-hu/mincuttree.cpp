// Problem: P4897 【模板】最小割树（Gomory-Hu Tree） (Template: Gomory-Hu Tree)
// Judge: Luogu
// Source URL: https://www.luogu.com.cn/problem/P4897
// Topic: Gomory-Hu tree
// Idea: vertices are 0..n in the input: shift them to 1..n+1 once. Build the tree with n max flows, then answer the
//   Q <= 10^5 queries from an all-pairs table filled by one DFS per vertex over the tree (O(n^2), n + 1 <= 501).
// Complexity: n Dinic runs on m <= 1500 edges, plus O(n^2 + Q).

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
    int n, m;
    if (scanf("%d %d", &n, &m) != 2) return 0;
    int N = n + 1;
    GomoryHu gh(N);
    for (int i = 0; i < m; ++i) {
        int u, v;
        long long w;
        scanf("%d %d %lld", &u, &v, &w);
        gh.add_edge(u + 1, v + 1, w);
    }
    gh.build();
    vector<vector<pair<int, long long>>> tree(N + 1);
    for (int v = 2; v <= N; ++v) tree[v].push_back({gh.parent[v], gh.weight[v]}), tree[gh.parent[v]].push_back({v, gh.weight[v]});
    vector<vector<long long>> cut(N + 1, vector<long long>(N + 1, 0));
    for (int a = 1; a <= N; ++a) {  // path minimum from a to every vertex
        vector<int> st = {a};
        vector<char> seen(N + 1, 0);
        seen[a] = 1;
        cut[a][a] = LLONG_MAX;
        while (!st.empty()) {
            int u = st.back();
            st.pop_back();
            for (auto [v, w] : tree[u])
                if (!seen[v]) seen[v] = 1, cut[a][v] = min(cut[a][u], w), st.push_back(v);
        }
    }
    int q;
    scanf("%d", &q);
    while (q--) {
        int u, v;
        scanf("%d %d", &u, &v);
        printf("%lld\n", cut[u + 1][v + 1]);
    }
    return 0;
}
