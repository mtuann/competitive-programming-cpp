// Problem: MCQUERY - MinCut Query
// Judge: VNOJ
// Source URL: https://oj.vnoi.info/problem/mcquery
// Topic: Gomory-Hu tree + DSU counting (same problem: Luogu P3329 [ZJOI2011] 最小割)
// Idea: build the Gomory-Hu tree (n - 1 max flows); minCut(s, t) is the smallest weight on the tree path. Add the tree
//   edges from the heaviest to the lightest with a DSU: when an edge of weight w joins parts of sizes a and b, exactly
//   a * b pairs get path minimum w. A query x is the number of pairs whose value is <= x: a prefix sum over the values.
// Complexity: per test n - 1 Dinic runs (n <= 150, m <= 3000), then O(n log n + q log n).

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
    int tests;
    if (scanf("%d", &tests) != 1) return 0;
    for (int tc = 1; tc <= tests; ++tc) {
        int n, m;
        scanf("%d %d", &n, &m);
        GomoryHu gh(n);
        for (int i = 0; i < m; ++i) {
            int u, v;
            long long c;
            scanf("%d %d %lld", &u, &v, &c);
            gh.add_edge(u, v, c);
        }
        gh.build();
        vector<int> order;
        for (int v = 2; v <= n; ++v) order.push_back(v);
        sort(order.begin(), order.end(), [&](int a, int b) { return gh.weight[a] > gh.weight[b]; });
        vector<int> dsu(n + 1), sz(n + 1, 1);
        for (int v = 1; v <= n; ++v) dsu[v] = v;
        auto find = [&](int x) {
            while (dsu[x] != x) x = dsu[x] = dsu[dsu[x]];
            return x;
        };
        vector<pair<long long, long long>> cnt;  // (cut value, number of pairs with exactly that value)
        for (int v : order) {
            int a = find(v), b = find(gh.parent[v]);
            cnt.push_back({gh.weight[v], 1LL * sz[a] * sz[b]});
            dsu[a] = b, sz[b] += sz[a];
        }
        sort(cnt.begin(), cnt.end());
        for (size_t i = 1; i < cnt.size(); ++i) cnt[i].second += cnt[i - 1].second;
        int q;
        scanf("%d", &q);
        while (q--) {
            long long x;
            scanf("%lld", &x);
            auto it = upper_bound(cnt.begin(), cnt.end(), make_pair(x, LLONG_MAX));
            printf("%lld\n", it == cnt.begin() ? 0LL : prev(it)->second);
        }
        if (tc != tests) printf("\n");
    }
    return 0;
}
